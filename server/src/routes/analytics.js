import express from 'express';
import db from '../db.js';
import analytics from '../analytics.js';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/analytics/dashboard
 * Get comprehensive analytics dashboard data
 */
router.get('/dashboard', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    // Get all drivers and orders
    const drivers = await db.query("SELECT * FROM users WHERE role = 'driver'");
    const orders = await db.query('SELECT * FROM orders');
    
    const metrics = analytics.calculateFleetMetrics(drivers.rows, orders.rows);
    
    // Time-series data for charts (last 7 days)
    const ordersPerDay = await db.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM orders
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    const revenuePerDay = await db.query(`
      SELECT DATE(created_at) as date, COALESCE(SUM(price), 0) as revenue
      FROM orders
      WHERE status = 'delivered' AND created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    res.json({
      success: true,
      data: {
        metrics,
        charts: {
          ordersPerDay: ordersPerDay.rows,
          revenuePerDay: revenuePerDay.rows
        }
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/analytics/driver/:id/performance
 * Get detailed driver performance metrics
 */
router.get('/driver/:id/performance', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const numericId = parseInt(id, 10);
    if (req.user.role === 'driver' && req.user.id !== numericId) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    if (!['admin', 'driver'].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const driver = await db.query("SELECT * FROM users WHERE role = 'driver' AND id = $1", [id]);
    if (driver.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Driver not found' });
    }
    
    const orders = await db.query('SELECT * FROM orders WHERE driver_id = $1', [id]);
    
    const score = analytics.calculateDriverScore(driver.rows[0], orders.rows);
    const completedOrders = orders.rows.filter(o => o.status === 'delivered');
    
    // Calculate detailed metrics
    const totalDistance = completedOrders.reduce((sum, o) => sum + (o.distance || 0), 0);
    const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.price || 0), 0);
    const avgDeliveryTime = analytics.calculateAvgDeliveryTime(completedOrders);
    
    res.json({
      success: true,
      data: {
        score,
        totalOrders: orders.rows.length,
        completedOrders: completedOrders.length,
        totalDistance: totalDistance.toFixed(2),
        totalRevenue,
        avgDeliveryTime,
        onTimeRate: analytics.calculateOnTimeRate(completedOrders),
        rating: driver.rows[0].rating || 4.0
      }
    });
  } catch (error) {
    console.error('Driver performance error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/analytics/predict-eta
 * Predict delivery ETA
 */
router.post('/predict-eta', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { orderId, driverId, trafficFactor = 1.0 } = req.body;
    
    const order = await db.query('SELECT * FROM orders WHERE id = $1', [orderId]);
    const driver = await db.query("SELECT * FROM users WHERE role = 'driver' AND id = $1", [driverId]);
    
    if (order.rows.length === 0 || driver.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Order or driver not found' });
    }
    
    const eta = analytics.predictETA(order.rows[0], driver.rows[0], trafficFactor);
    
    res.json({
      success: true,
      data: eta
    });
  } catch (error) {
    console.error('ETA prediction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/analytics/optimize-route
 * Optimize delivery route for multiple stops
 */
router.post('/optimize-route', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { stops } = req.body;
    
    if (!Array.isArray(stops) || stops.length < 2) {
      return res.status(400).json({ 
        success: false, 
        error: 'At least 2 stops required' 
      });
    }
    
    const optimized = analytics.optimizeRoute(stops);
    
    // Calculate total distance and time
    let totalDistance = 0;
    for (let i = 0; i < optimized.length - 1; i++) {
      const dist = analytics.calculateDistance(
        optimized[i].lat, optimized[i].lng,
        optimized[i + 1].lat, optimized[i + 1].lng
      );
      totalDistance += dist;
    }
    
    const estimatedTime = Math.round((totalDistance / 30) * 60); // 30 km/h avg
    
    res.json({
      success: true,
      data: {
        route: optimized,
        totalDistance: totalDistance.toFixed(2),
        estimatedTime,
        savings: stops.length > 2 ? '15-25%' : '0%'
      }
    });
  } catch (error) {
    console.error('Route optimization error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/analytics/auto-assign
 * Auto-assign order to best available driver
 */
router.post('/auto-assign', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { orderId } = req.body;
    
    const order = await db.query('SELECT * FROM orders WHERE id = $1', [orderId]);
    if (order.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    
    const drivers = await db.query("SELECT * FROM users WHERE role = 'driver'");
    const bestDriver = analytics.autoAssignDriver(order.rows[0], drivers.rows);
    
    if (!bestDriver) {
      return res.status(404).json({ 
        success: false, 
        error: 'No available drivers' 
      });
    }
    
    // Update order with assigned driver
    await db.query(
      'UPDATE orders SET driver_id = $1, status = $2 WHERE id = $3',
      [bestDriver.id, 'accepted', orderId]
    );
    
    res.json({
      success: true,
      data: {
        driver: bestDriver,
        orderId
      }
    });
  } catch (error) {
    console.error('Auto-assign error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/analytics/calculate-price
 * Calculate dynamic pricing for order
 */
router.post('/calculate-price', async (req, res) => {
  try {
    const { pickupLat, pickupLng, deliveryLat, deliveryLng, demandMultiplier = 1.0 } = req.body;
    
    if (!pickupLat || !pickupLng || !deliveryLat || !deliveryLng) {
      return res.status(400).json({ 
        success: false, 
        error: 'All coordinates required' 
      });
    }
    
    const order = {
      pickup_lat: pickupLat,
      pickup_lng: pickupLng,
      delivery_lat: deliveryLat,
      delivery_lng: deliveryLng
    };
    
    const pricing = analytics.calculateDynamicPrice(order, demandMultiplier);
    
    res.json({
      success: true,
      data: pricing
    });
  } catch (error) {
    console.error('Price calculation error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/analytics/heatmap
 * Get delivery heatmap data
 */
router.get('/heatmap', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const orders = await db.query(`
      SELECT delivery_lat as lat, delivery_lng as lng, COUNT(*) as intensity
      FROM orders
      WHERE delivery_lat IS NOT NULL AND delivery_lng IS NOT NULL
      GROUP BY delivery_lat, delivery_lng
      HAVING COUNT(*) > 1
      ORDER BY intensity DESC
      LIMIT 100
    `);
    
    res.json({
      success: true,
      data: orders.rows
    });
  } catch (error) {
    console.error('Heatmap error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
