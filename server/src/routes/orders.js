import express from "express";
import pool from "../db.js";
import { authenticateToken, authorizeRole } from "../middleware/auth.js";

const router = express.Router();

// POST public booking (customer-facing, no auth required)
router.post("/public-booking", async (req, res) => {
  try {
    const {
      customer_name,
      customer_email,
      customer_phone,
      pickup_address,
      pickup_lat,
      pickup_lng,
      delivery_address,
      delivery_lat,
      delivery_lng,
      weight_kg,
    } = req.body;

    if (
      !customer_name ||
      !customer_phone ||
      !pickup_address ||
      !delivery_address
    ) {
      return res.status(400).json({
        success: false,
        error:
          "customer_name, customer_phone, pickup_address, and delivery_address are required",
      });
    }

    const email =
      customer_email?.trim() ||
      `guest+${Date.now()}@fleet.local`;

    // Reuse an existing customer account if email exists, else create one.
    const existingCustomer = await pool.query(
      `SELECT id FROM users WHERE email = $1`,
      [email]
    );

    let customerId;
    if (existingCustomer.rows.length > 0) {
      customerId = existingCustomer.rows[0].id;
    } else {
      const customerResult = await pool.query(
        `INSERT INTO users (name, email, phone, password_hash, role, is_active)
         VALUES ($1, $2, $3, $4, 'customer', true)
         RETURNING id`,
        [customer_name, email, customer_phone, `guest_${Date.now()}`]
      );
      customerId = customerResult.rows[0].id;
    }

    const pickupCoords = getCoordinates(pickup_lat, pickup_lng, pickup_address, 0);
    const deliveryCoords = getCoordinates(
      delivery_lat,
      delivery_lng,
      delivery_address,
      1
    );

    const distance = calculateDistance(
      pickupCoords.lat,
      pickupCoords.lng,
      deliveryCoords.lat,
      deliveryCoords.lng
    );

    // Basic pricing model so customers see an estimated price instantly.
    const weight = parseFloat(weight_kg || 1);
    const estimatedPrice = Math.max(80, Math.round(distance * 18 + weight * 6));
    const orderNumber = `ORD${Date.now()}`;

    const orderResult = await pool.query(
      `INSERT INTO orders
       (order_number, customer_id, pickup_address, pickup_lat, pickup_lng,
        delivery_address, delivery_lat, delivery_lng, weight_kg, distance_km, price, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
       RETURNING *`,
      [
        orderNumber,
        customerId,
        pickup_address,
        pickupCoords.lat,
        pickupCoords.lng,
        delivery_address,
        deliveryCoords.lat,
        deliveryCoords.lng,
        weight,
        distance,
        estimatedPrice,
      ]
    );

    let createdOrder = orderResult.rows[0];
    const availableVehicle = await findBestAvailableVehicle();

    // Auto-dispatch: immediately assign nearest available driver/vehicle.
    if (availableVehicle?.driver_id) {
      const assignment = await pool.query(
        `UPDATE orders
         SET driver_id = $1,
             vehicle_id = $2,
             status = 'assigned',
             assigned_at = CURRENT_TIMESTAMP,
             estimated_duration_mins = GREATEST(15, ROUND((distance_km / 28.0) * 60))
         WHERE id = $3
         RETURNING *`,
        [availableVehicle.driver_id, availableVehicle.id, createdOrder.id]
      );
      createdOrder = assignment.rows[0];

      await pool.query(
        `UPDATE vehicles SET status = 'busy', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [availableVehicle.id]
      );
    }

    const customerBaseUrl = process.env.CLIENT_URL || `${req.protocol}://${req.get("host")}`;
    const trackingUrl = `${customerBaseUrl}/track/${createdOrder.id}`;

    res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: {
        ...createdOrder,
        tracking_url: trackingUrl,
        dispatch_status: availableVehicle?.driver_id ? "assigned" : "pending_assignment",
      },
    });
  } catch (error) {
    console.error("Error creating public booking:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET all orders
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { status, driver_id, customer_id, assigned } = req.query;
    
    let query = `
      SELECT o.*, 
             u.name as driver_name,
             c.name as customer_name,
             v.vehicle_number,
             v.vehicle_type
      FROM orders o
      LEFT JOIN users u ON o.driver_id = u.id
      LEFT JOIN users c ON o.customer_id = c.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (status) {
      params.push(status);
      query += ` AND o.status = $${params.length}`;
    }
    
    if (driver_id) {
      params.push(driver_id);
      query += ` AND o.driver_id = $${params.length}`;
    }
    
    if (customer_id) {
      params.push(customer_id);
      query += ` AND o.customer_id = $${params.length}`;
    }

    if (assigned === "true") {
      query += ` AND o.status IN ('assigned', 'picked_up', 'in_transit')`;
    }

    // Role-based data visibility
    if (req.user.role === "driver") {
      params.push(req.user.id);
      query += ` AND o.driver_id = $${params.length}`;
    } else if (req.user.role === "customer") {
      params.push(req.user.id);
      query += ` AND o.customer_id = $${params.length}`;
    }
    
    query += ` ORDER BY o.created_at DESC`;
    
    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET single order by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT o.*, 
              u.name as driver_name,
              u.phone as driver_phone,
              c.name as customer_name,
              c.phone as customer_phone,
              v.vehicle_number,
              v.vehicle_type
       FROM orders o
       LEFT JOIN users u ON o.driver_id = u.id
       LEFT JOIN users c ON o.customer_id = c.id
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       WHERE o.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST create new order
router.post("/", authenticateToken, authorizeRole("admin", "customer"), async (req, res) => {
  try {
    const {
      customer_id,
      pickup_address,
      pickup_lat,
      pickup_lng,
      delivery_address,
      delivery_lat,
      delivery_lng,
      weight_kg,
      price,
    } = req.body;
    
    // Validate required fields
    const effectiveCustomerId =
      req.user.role === "customer" ? req.user.id : customer_id;

    if (!effectiveCustomerId || !pickup_address || !pickup_lat || !pickup_lng || 
        !delivery_address || !delivery_lat || !delivery_lng) {
      return res.status(400).json({ 
        success: false, 
        error: "Missing required fields" 
      });
    }
    
    // Generate order number
    const orderNumber = `ORD${Date.now()}`;
    
    // Calculate estimated distance (simple Haversine formula)
    const distance = calculateDistance(
      pickup_lat, pickup_lng,
      delivery_lat, delivery_lng
    );
    
    const result = await pool.query(
      `INSERT INTO orders 
       (order_number, customer_id, pickup_address, pickup_lat, pickup_lng,
        delivery_address, delivery_lat, delivery_lng, weight_kg, distance_km, price, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
       RETURNING *`,
      [orderNumber, effectiveCustomerId, pickup_address, pickup_lat, pickup_lng,
       delivery_address, delivery_lat, delivery_lng, weight_kg, distance, price]
    );
    
    res.status(201).json({ 
      success: true, 
      data: result.rows[0],
      message: "Order created successfully" 
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET order by order number (public tracking helper)
router.get("/track/:orderNumber", async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const result = await pool.query(
      `SELECT o.*,
              u.name as driver_name,
              u.phone as driver_phone,
              c.name as customer_name,
              c.phone as customer_phone,
              v.vehicle_number,
              v.vehicle_type
       FROM orders o
       LEFT JOIN users u ON o.driver_id = u.id
       LEFT JOIN users c ON o.customer_id = c.id
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       WHERE o.order_number = $1`,
      [orderNumber]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Error fetching order by order number:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH update order status
router.patch("/:id/status", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid status" 
      });
    }
    
    // Update timestamp based on status
    let timestampField = null;
    if (status === 'assigned') timestampField = 'assigned_at';
    else if (status === 'picked_up') timestampField = 'picked_up_at';
    else if (status === 'delivered') timestampField = 'delivered_at';
    else if (status === 'cancelled') timestampField = 'cancelled_at';
    
    const orderResult = await pool.query(`SELECT * FROM orders WHERE id = $1`, [id]);
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }
    const order = orderResult.rows[0];

    if (req.user.role === "driver" && order.driver_id !== req.user.id) {
      return res.status(403).json({ success: false, error: "Driver cannot update this order" });
    }
    if (req.user.role === "customer" && order.customer_id !== req.user.id) {
      return res.status(403).json({ success: false, error: "Customer cannot update this order" });
    }

    if (req.user.role === "driver") {
      const allowed = ["picked_up", "in_transit", "delivered"];
      if (!allowed.includes(status)) {
        return res.status(403).json({ success: false, error: "Driver cannot set this status" });
      }
    }
    if (req.user.role === "customer" && status !== "cancelled") {
      return res.status(403).json({ success: false, error: "Customer can only cancel order" });
    }

    let query = `UPDATE orders SET status = $1`;
    const params = [status, id];
    
    if (timestampField) {
      query += `, ${timestampField} = CURRENT_TIMESTAMP`;
    }
    
    query += ` WHERE id = $2 RETURNING *`;
    
    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    if ((status === "delivered" || status === "cancelled") && result.rows[0].vehicle_id) {
      await pool.query(
        `UPDATE vehicles SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [result.rows[0].vehicle_id]
      );
    }
    
    res.json({ 
      success: true, 
      data: result.rows[0],
      message: `Order status updated to ${status}` 
    });
  } catch (error) {
    console.error("Error updating order:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH assign driver to order
router.patch("/:id/assign", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { driver_id, vehicle_id } = req.body;
    
    if (!driver_id || !vehicle_id) {
      return res.status(400).json({ 
        success: false, 
        error: "driver_id and vehicle_id are required" 
      });
    }
    
    // Check if driver and vehicle are available
    const vehicleCheck = await pool.query(
      `SELECT * FROM vehicles WHERE id = $1 AND status = 'available'`,
      [vehicle_id]
    );
    
    if (vehicleCheck.rows.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: "Vehicle not available" 
      });
    }
    
    // Start transaction
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Update order
      const orderResult = await client.query(
        `UPDATE orders 
         SET driver_id = $1, vehicle_id = $2, status = 'assigned', assigned_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND status = 'pending'
         RETURNING *`,
        [driver_id, vehicle_id, id]
      );
      
      if (orderResult.rows.length === 0) {
        throw new Error("Order not found or already assigned");
      }
      
      // Update vehicle status
      await client.query(
        `UPDATE vehicles SET status = 'busy' WHERE id = $1`,
        [vehicle_id]
      );
      
      await client.query('COMMIT');
      
      res.json({ 
        success: true, 
        data: orderResult.rows[0],
        message: "Driver assigned successfully" 
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Error assigning driver:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE order (soft delete by setting status to cancelled)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const ownershipCheck = await pool.query(
      `SELECT customer_id FROM orders WHERE id = $1`,
      [id]
    );

    if (ownershipCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }
    if (
      req.user.role === "customer" &&
      ownershipCheck.rows[0].customer_id !== req.user.id
    ) {
      return res.status(403).json({ success: false, error: "Customer cannot cancel this order" });
    }

    const result = await pool.query(
      `UPDATE orders 
       SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status NOT IN ('delivered', 'cancelled')
       RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "Order not found or cannot be cancelled" 
      });
    }
    
    // Free up the vehicle if assigned
    if (result.rows[0].vehicle_id) {
      await pool.query(
        `UPDATE vehicles SET status = 'available' WHERE id = $1`,
        [result.rows[0].vehicle_id]
      );
    }
    
    res.json({ 
      success: true, 
      data: result.rows[0],
      message: "Order cancelled successfully" 
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Helper function: Calculate distance using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
}

function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

function getCoordinates(lat, lng, address, seedShift = 0) {
  const parsedLat = parseFloat(lat);
  const parsedLng = parseFloat(lng);

  if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
    return { lat: parsedLat, lng: parsedLng };
  }

  // Deterministic fallback around Bangalore based on address text hash.
  const baseLat = 12.9716;
  const baseLng = 77.5946;
  const hash = Array.from(String(address || "location")).reduce(
    (acc, ch) => acc + ch.charCodeAt(0),
    0
  );
  const latOffset = ((hash + seedShift * 113) % 50) / 1000;
  const lngOffset = ((hash + seedShift * 157) % 50) / 1000;

  return {
    lat: baseLat + latOffset,
    lng: baseLng + lngOffset,
  };
}

async function findBestAvailableVehicle() {
  const result = await pool.query(
    `SELECT v.id, v.driver_id
     FROM vehicles v
     JOIN users u ON u.id = v.driver_id
     WHERE v.status = 'available'
       AND u.role = 'driver'
       AND u.is_active = true
     ORDER BY v.updated_at ASC NULLS FIRST, v.id ASC
     LIMIT 1`
  );
  return result.rows[0] || null;
}

export default router;
