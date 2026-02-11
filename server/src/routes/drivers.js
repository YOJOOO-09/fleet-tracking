import express from "express";
import pool from "../db.js";
import redisClient from "../redis.js";
import bcrypt from "bcryptjs";
import { authenticateToken, authorizeRole } from "../middleware/auth.js";

const router = express.Router();

// GET all drivers
router.get("/", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { status, available_only } = req.query;
    
    let query = `
      SELECT u.*, v.vehicle_number, v.vehicle_type, v.status as vehicle_status
      FROM users u
      LEFT JOIN vehicles v ON u.id = v.driver_id
      WHERE u.role = 'driver'
    `;
    
    const params = [];
    
    if (available_only === 'true') {
      query += ` AND v.status = 'available'`;
    }
    
    query += ` ORDER BY u.name`;
    
    const result = await pool.query(query, params);
    
    // Enrich with live location from Redis
    for (let driver of result.rows) {
      try {
        const locationData = await redisClient.get(`driver:location:${driver.id}`);
        if (locationData) {
          driver.currentLocation = JSON.parse(locationData);
        }
      } catch (err) {
        console.error(`Error fetching location for driver ${driver.id}:`, err);
      }
    }
    
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("Error fetching drivers:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET single driver with details
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.role === "driver" && req.user.id !== parseInt(id, 10)) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    if (!["admin", "driver"].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    
    const result = await pool.query(
      `SELECT u.*, v.id as vehicle_id, v.vehicle_number, v.vehicle_type, 
              v.capacity_kg, v.status as vehicle_status
       FROM users u
       LEFT JOIN vehicles v ON u.id = v.driver_id
       WHERE u.id = $1 AND u.role = 'driver'`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Driver not found" });
    }
    
    const driver = result.rows[0];
    
    // Get current location from Redis
    try {
      const locationData = await redisClient.get(`driver:location:${id}`);
      if (locationData) {
        driver.currentLocation = JSON.parse(locationData);
      }
    } catch (err) {
      console.error(`Error fetching location:`, err);
    }
    
    // Get active orders
    const ordersResult = await pool.query(
      `SELECT * FROM orders 
       WHERE driver_id = $1 AND status NOT IN ('delivered', 'cancelled')
       ORDER BY created_at DESC`,
      [id]
    );
    driver.activeOrders = ordersResult.rows;
    
    // Get today's completed orders count
    const statsResult = await pool.query(
      `SELECT COUNT(*) as completed_today
       FROM orders
       WHERE driver_id = $1 
       AND status = 'delivered'
       AND DATE(delivered_at) = CURRENT_DATE`,
      [id]
    );
    driver.stats = { completedToday: parseInt(statsResult.rows[0].completed_today) };
    
    res.json({ success: true, data: driver });
  } catch (error) {
    console.error("Error fetching driver:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET driver's location history
router.get("/:id/location-history", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { order_id, hours = 24 } = req.query;
    if (req.user.role === "driver" && req.user.id !== parseInt(id, 10)) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    if (!["admin", "driver"].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    
    let query = `
      SELECT * FROM location_history
      WHERE driver_id = $1
      AND timestamp >= NOW() - INTERVAL '${parseInt(hours)} hours'
    `;
    
    const params = [id];
    
    if (order_id) {
      params.push(order_id);
      query += ` AND order_id = $${params.length}`;
    }
    
    query += ` ORDER BY timestamp ASC`;
    
    const result = await pool.query(query, params);
    
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("Error fetching location history:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET driver performance stats
router.get("/:id/stats", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '30' } = req.query; // days
    if (req.user.role === "driver" && req.user.id !== parseInt(id, 10)) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    if (!["admin", "driver"].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    
    const stats = await pool.query(
      `SELECT 
        COUNT(*) as total_deliveries,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_deliveries,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_deliveries,
        AVG(actual_duration_mins) as avg_delivery_time,
        SUM(distance_km) as total_distance,
        AVG(distance_km) as avg_distance
       FROM orders
       WHERE driver_id = $1
       AND created_at >= NOW() - INTERVAL '${parseInt(period)} days'`,
      [id]
    );
    
    res.json({ success: true, data: stats.rows[0] });
  } catch (error) {
    console.error("Error fetching driver stats:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST create new driver
router.post("/", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false, 
        error: "Name, email, and password are required" 
      });
    }
    
    const password_hash = await bcrypt.hash(password, 10);
    
    const result = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'driver')
       RETURNING id, name, email, phone, role, created_at`,
      [name, email, phone, password_hash]
    );
    
    res.status(201).json({ 
      success: true, 
      data: result.rows[0],
      message: "Driver created successfully" 
    });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ 
        success: false, 
        error: "Email already exists" 
      });
    }
    console.error("Error creating driver:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH update driver status
router.patch("/:id/status", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    
    const result = await pool.query(
      `UPDATE users SET is_active = $1 WHERE id = $2 AND role = 'driver' RETURNING *`,
      [is_active, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Driver not found" });
    }
    
    res.json({ 
      success: true, 
      data: result.rows[0],
      message: `Driver ${is_active ? 'activated' : 'deactivated'}` 
    });
  } catch (error) {
    console.error("Error updating driver status:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
