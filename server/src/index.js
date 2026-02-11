import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./db.js";
import redisClient from "./redis.js";

// Import routes
import authRoutes from "./routes/auth.js";
import driversRoutes from "./routes/drivers.js";
import ordersRoutes from "./routes/orders.js";
import vehiclesRoutes from "./routes/vehicles.js";
import gamificationRoutes from "./routes/gamification.js";
import predictionsRoutes from "./routes/predictions.js";
import sharingRoutes from "./routes/sharing.js";
import notificationsRoutes from "./routes/notifications.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    database: pool ? "connected" : "disconnected",
    redis: redisClient.isOpen ? "connected" : "disconnected",
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/drivers", driversRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/vehicles", vehiclesRoutes);
app.use("/api/gamification", gamificationRoutes);
app.use("/api/predictions", predictionsRoutes);
app.use("/api/sharing", sharingRoutes);
app.use("/api/notifications", notificationsRoutes);

// Socket.io namespaces for different user types
const driverNamespace = io.of("/driver");
const customerNamespace = io.of("/customer");
const adminNamespace = io.of("/admin");

// Driver WebSocket handlers
driverNamespace.on("connection", (socket) => {
  console.log(`🚗 Driver connected: ${socket.id}`);

  socket.on("driver:authenticate", async (data) => {
    const { driverId } = data;
    socket.driverId = driverId;
    socket.join(`driver:${driverId}`);
    console.log(`✅ Driver ${driverId} authenticated`);
  });

  socket.on("location:update", async (data) => {
    const { driverId, latitude, longitude, speed, heading, orderId } = data;

    const locationData = {
      lat: latitude,
      lng: longitude,
      speed: speed || 0,
      heading: heading || 0,
      timestamp: Date.now(),
      driverId,
    };

    try {
      // Store in Redis for fast access (expires in 5 minutes)
      await redisClient.setEx(
        `driver:location:${driverId}`,
        300,
        JSON.stringify(locationData)
      );

      // Store in PostgreSQL for history
      await pool.query(
        `INSERT INTO location_history 
         (driver_id, order_id, latitude, longitude, speed_kmph, heading)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [driverId, orderId || null, latitude, longitude, speed, heading]
      );

      // Broadcast to admin dashboard
      adminNamespace.emit("driver:location:updated", {
        driverId,
        ...locationData,
      });

      // If driver has active order, notify customer
      if (orderId) {
        customerNamespace.to(`order:${orderId}`).emit("delivery:location:updated", {
          orderId,
          location: { latitude, longitude },
          speed,
        });
      }

      socket.emit("location:update:success", { timestamp: Date.now() });
    } catch (error) {
      console.error("Error updating location:", error);
      socket.emit("error", { message: "Failed to update location" });
    }
  });

  socket.on("disconnect", () => {
    console.log(`🚗 Driver disconnected: ${socket.id}`);
  });
});

// Customer WebSocket handlers
customerNamespace.on("connection", (socket) => {
  console.log(`👤 Customer connected: ${socket.id}`);

  socket.on("track:order", async (data) => {
    const { orderId } = data;
    socket.join(`order:${orderId}`);

    try {
      // Get order details with current driver location
      const orderResult = await pool.query(
        `SELECT o.*, 
                u.name as driver_name, 
                u.phone as driver_phone,
                v.vehicle_number, 
                v.vehicle_type
         FROM orders o
         LEFT JOIN users u ON o.driver_id = u.id
         LEFT JOIN vehicles v ON o.vehicle_id = v.id
         WHERE o.id = $1`,
        [orderId]
      );

      if (orderResult.rows.length > 0) {
        const order = orderResult.rows[0];

        // Get current driver location from Redis
        if (order.driver_id) {
          const locationData = await redisClient.get(
            `driver:location:${order.driver_id}`
          );
          if (locationData) {
            order.currentLocation = JSON.parse(locationData);
          }
        }

        socket.emit("order:initial:data", order);
      }
    } catch (error) {
      console.error("Error fetching order:", error);
      socket.emit("error", { message: "Order not found" });
    }
  });

  socket.on("disconnect", () => {
    console.log(`👤 Customer disconnected: ${socket.id}`);
  });
});

// Admin WebSocket handlers
adminNamespace.on("connection", (socket) => {
  console.log(`👨‍💼 Admin connected: ${socket.id}`);

  socket.on("request:all:drivers", async () => {
    try {
      // Get all driver location keys from Redis
      const keys = await redisClient.keys("driver:location:*");
      const drivers = [];

      for (const key of keys) {
        const data = await redisClient.get(key);
        if (data) {
          drivers.push(JSON.parse(data));
        }
      }

      socket.emit("drivers:data", drivers);
    } catch (error) {
      console.error("Error fetching drivers:", error);
      socket.emit("error", { message: "Failed to fetch drivers" });
    }
  });

  socket.on("disconnect", () => {
    console.log(`👨‍💼 Admin disconnected: ${socket.id}`);
  });
});

// ==================== CUSTOMER NAMESPACE ====================
/**
 * Customer Namespace - /customer
 * 
 * What it does:
 * - Customers join specific order rooms
 * - Receive real-time driver location updates for their order
 * - Receive order status updates
 */
customerNamespace.on("connection", (socket) => {
  console.log(`👤 Customer connected: ${socket.id}`);
  
  // Customer joins order-specific room
  socket.on("join:order", (orderId) => {
    console.log(`👤 Customer ${socket.id} joined order room: ${orderId}`);
    socket.join(`order:${orderId}`);
    
    // Send initial order status
    socket.emit("order:joined", { orderId });
  });
  
  // Customer leaves order room
  socket.on("leave:order", (orderId) => {
    console.log(`👤 Customer ${socket.id} left order room: ${orderId}`);
    socket.leave(`order:${orderId}`);
  });
  
  socket.on("disconnect", () => {
    console.log(`👤 Customer disconnected: ${socket.id}`);
  });
});

// Import routes
import ordersRouter from "./routes/orders.js";
import driversRouter from "./routes/drivers.js";
import vehiclesRouter from "./routes/vehicles.js";
import authRouter from "./routes/auth.js";
import analyticsRouter from "./routes/analytics.js";

app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/drivers', driversRouter);
app.use('/api/vehicles', vehiclesRouter);
app.use('/api/analytics', analyticsRouter);

// Analytics endpoint
app.get('/api/analytics', async (req, res) => {
  try {
    const { range = '7days' } = req.query;
    
    // Calculate date range
    const days = range === '7days' ? 7 : range === '30days' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get total orders
    const totalResult = await pool.query(
      'SELECT COUNT(*) as total FROM orders WHERE created_at >= $1',
      [startDate]
    );
    
    // Get completed orders
    const completedResult = await pool.query(
      'SELECT COUNT(*) as total FROM orders WHERE status = $1 AND created_at >= $2',
      ['delivered', startDate]
    );
    
    // Get active drivers (those with recent location updates)
    const activeDriversResult = await pool.query(
      'SELECT COUNT(DISTINCT driver_id) as total FROM location_history WHERE timestamp >= NOW() - INTERVAL \'5 minutes\''
    );
    
    // Get deliveries over time
    const deliveriesOverTime = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'pending' OR status = 'assigned' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled
      FROM orders
      WHERE created_at >= $1
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `, [startDate]);
    
    // Get driver stats
    const driverStats = await pool.query(`
      SELECT 
        u.name,
        COUNT(o.id) as deliveries,
        COALESCE(AVG(CASE WHEN o.status = 'delivered' THEN 5 ELSE 4 END), 4.5) as rating
      FROM users u
      LEFT JOIN orders o ON u.id = o.driver_id
      WHERE u.role = 'driver'
      GROUP BY u.id, u.name
      ORDER BY deliveries DESC
      LIMIT 5
    `);
    
    // Get recent orders
    const recentOrders = await pool.query(`
      SELECT o.*, u.name as driver_name
      FROM orders o
      LEFT JOIN users u ON o.driver_id = u.id
      ORDER BY o.created_at DESC
      LIMIT 10
    `);
    
    const analytics = {
      totalOrders: parseInt(totalResult.rows[0].total),
      completedOrders: parseInt(completedResult.rows[0].total),
      activeDrivers: parseInt(activeDriversResult.rows[0].total),
      revenue: Math.floor(Math.random() * 50000) + 10000, // Mock revenue
      avgDeliveryTime: 32, // Mock avg time
      successRate: 94, // Mock success rate
      deliveriesOverTime: deliveriesOverTime.rows.map(row => ({
        date: row.date.toISOString().split('T')[0],
        completed: parseInt(row.completed),
        pending: parseInt(row.pending),
        cancelled: parseInt(row.cancelled)
      })),
      driverStats: driverStats.rows.map(row => ({
        name: row.name,
        deliveries: parseInt(row.deliveries),
        rating: parseFloat(row.rating).toFixed(1)
      })),
      recentOrders: recentOrders.rows
    };
    
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('❌ Error fetching analytics:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});


const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 WebSocket server ready`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});