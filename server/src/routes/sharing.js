import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import QRCode from 'qrcode';

const router = express.Router();

// ============================================================================
// FILE UPLOAD CONFIGURATION
// ============================================================================

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), 'uploads', 'pod');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `pod_${Date.now()}_${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// ============================================================================
// PROOF OF DELIVERY ENDPOINTS
// ============================================================================

// Submit proof of delivery
router.post('/pod/submit', authenticateToken, upload.single('photo'), async (req, res) => {
  try {
    const { orderId, signatureData, notes, recipientName, latitude, longitude } = req.body;
    const driverId = req.user.id;
    const photoUrl = req.file ? `/uploads/pod/${req.file.filename}` : null;
    
    // Verify order belongs to driver
    const orderCheck = await pool.query(
      'SELECT * FROM orders WHERE id = $1 AND driver_id = $2',
      [orderId, driverId]
    );
    
    if (orderCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Order not found or not assigned to you' });
    }
    
    // Insert proof of delivery
    const result = await pool.query(`
      INSERT INTO proof_of_delivery (
        order_id, driver_id, photo_url, signature_data, notes, 
        latitude, longitude, recipient_name
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (order_id) 
      DO UPDATE SET
        photo_url = $3,
        signature_data = $4,
        notes = $5,
        latitude = $6,
        longitude = $7,
        recipient_name = $8,
        delivered_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [orderId, driverId, photoUrl, signatureData, notes, latitude, longitude, recipientName]);
    
    // Update order status to delivered
    await pool.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['delivered', orderId]
    );
    
    res.json({
      success: true,
      proofOfDelivery: result.rows[0]
    });
  } catch (error) {
    console.error('Error submitting proof of delivery:', error);
    res.status(500).json({ error: 'Failed to submit proof of delivery' });
  }
});

// Get proof of delivery for an order
router.get('/pod/order/:orderId', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const result = await pool.query(`
      SELECT 
        p.*,
        u.name as driver_name
      FROM proof_of_delivery p
      JOIN users u ON p.driver_id = u.id
      WHERE p.order_id = $1
    `, [orderId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proof of delivery not found' });
    }
    
    res.json({
      success: true,
      proofOfDelivery: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching proof of delivery:', error);
    res.status(500).json({ error: 'Failed to fetch proof of delivery' });
  }
});

// ============================================================================
// SHAREABLE TRACKING LINKS
// ============================================================================

// Create shareable tracking link for an order
router.post('/share/create', authenticateToken, async (req, res) => {
  try {
    const { orderId, expiresInHours = 48 } = req.body;
    
    // Verify order exists and user has access
    const orderCheck = await pool.query(`
      SELECT o.*, u.role 
      FROM orders o
      JOIN users u ON u.id = $1
      WHERE o.id = $2 
      AND (o.customer_id = $1 OR o.driver_id = $1 OR u.role = 'admin')
    `, [req.user.id, orderId]);
    
    if (orderCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Order not found or access denied' });
    }
    
    // Generate unique token
    const shareToken = uuidv4();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresInHours);
    
    // Create tracking link
    const result = await pool.query(`
      INSERT INTO tracking_links (order_id, share_token, expires_at)
      VALUES ($1, $2, $3)
      ON CONFLICT (order_id)
      DO UPDATE SET 
        share_token = $2,
        expires_at = $3,
        is_active = true,
        created_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [orderId, shareToken, expiresAt]);
    
    const trackingLink = result.rows[0];
    const shareUrl = `${req.protocol}://${req.get('host')}/track/${shareToken}`;
    
    // Generate QR code
    const qrCode = await QRCode.toDataURL(shareUrl);
    
    res.json({
      success: true,
      trackingLink: {
        ...trackingLink,
        shareUrl,
        qrCode
      }
    });
  } catch (error) {
    console.error('Error creating tracking link:', error);
    res.status(500).json({ error: 'Failed to create tracking link' });
  }
});

// Get order details via shareable link (no auth required)
router.get('/share/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    // Get tracking link
    const linkResult = await pool.query(`
      SELECT * FROM tracking_links
      WHERE share_token = $1
      AND is_active = true
      AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
    `, [token]);
    
    if (linkResult.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Tracking link not found or expired',
        expired: true
      });
    }
    
    const trackingLink = linkResult.rows[0];
    
    // Update view count and last viewed
    await pool.query(`
      UPDATE tracking_links
      SET view_count = view_count + 1,
          last_viewed_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [trackingLink.id]);
    
    // Get order details
    const orderResult = await pool.query(`
      SELECT 
        o.id,
        o.status,
        o.pickup_location,
        o.delivery_location,
        o.pickup_lat,
        o.pickup_lng,
        o.delivery_lat,
        o.delivery_lng,
        o.created_at,
        o.updated_at,
        d.name as driver_name,
        d.phone as driver_phone,
        d.current_lat as driver_lat,
        d.current_lng as driver_lng,
        pod.photo_url,
        pod.delivered_at,
        pod.recipient_name
      FROM orders o
      LEFT JOIN users d ON o.driver_id = d.id
      LEFT JOIN proof_of_delivery pod ON o.id = pod.order_id
      WHERE o.id = $1
    `, [trackingLink.order_id]);
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const order = orderResult.rows[0];
    
    // Calculate estimated time (if in progress)
    let estimatedTime = null;
    if (order.status === 'in_progress' && order.driver_lat && order.delivery_lat) {
      // Simple ETA calculation (5 minutes per km, this is simplified)
      const distance = calculateDistance(
        order.driver_lat, order.driver_lng,
        order.delivery_lat, order.delivery_lng
      );
      estimatedTime = Math.round(distance * 5); // minutes
    }
    
    res.json({
      success: true,
      order: {
        ...order,
        estimatedTime
      },
      viewCount: trackingLink.view_count + 1
    });
  } catch (error) {
    console.error('Error fetching shared tracking:', error);
    res.status(500).json({ error: 'Failed to fetch tracking information' });
  }
});

// Get tracking link for an order
router.get('/share/order/:orderId', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const result = await pool.query(`
      SELECT * FROM tracking_links
      WHERE order_id = $1
      AND is_active = true
    `, [orderId]);
    
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        trackingLink: null
      });
    }
    
    const trackingLink = result.rows[0];
    const shareUrl = `${req.protocol}://${req.get('host')}/track/${trackingLink.share_token}`;
    const qrCode = await QRCode.toDataURL(shareUrl);
    
    res.json({
      success: true,
      trackingLink: {
        ...trackingLink,
        shareUrl,
        qrCode
      }
    });
  } catch (error) {
    console.error('Error fetching tracking link:', error);
    res.status(500).json({ error: 'Failed to fetch tracking link' });
  }
});

// Deactivate tracking link
router.delete('/share/:orderId', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    
    await pool.query(`
      UPDATE tracking_links
      SET is_active = false
      WHERE order_id = $1
    `, [orderId]);
    
    res.json({
      success: true,
      message: 'Tracking link deactivated'
    });
  } catch (error) {
    console.error('Error deactivating tracking link:', error);
    res.status(500).json({ error: 'Failed to deactivate tracking link' });
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

export default router;
