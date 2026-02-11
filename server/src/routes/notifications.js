import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import webpush from 'web-push';

const router = express.Router();

// ============================================================================
// WEB PUSH CONFIGURATION
// ============================================================================

// Generate VAPID keys (run once and store in environment variables)
// const vapidKeys = webpush.generateVAPIDKeys();
// console.log('VAPID_PUBLIC_KEY:', vapidKeys.publicKey);
// console.log('VAPID_PRIVATE_KEY:', vapidKeys.privateKey);

// Configure web-push with VAPID keys
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BKxBvK9K6r7c_nZ9TQYmYm4iVJ8JzL5k4_wYLtRqXhMqR0E1bZGqEn7QwXJ3K9oL_RYL5jK8r7fZ_tXqLhYmJ5Q';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'xQs_K7r8fZtYqLjJ9oL_RXJ3K8r7c_nZ9TQYmYm4iVJ8';

webpush.setVapidDetails(
  'mailto:admin@fleettracker.com',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

// ============================================================================
// SUBSCRIPTION MANAGEMENT
// ============================================================================

// Subscribe to push notifications
router.post('/subscribe', authenticateToken, async (req, res) => {
  try {
    const { subscription } = req.body;
    const userId = req.user.id;
    
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Invalid subscription object' });
    }
    
    // Store subscription in database
    const result = await pool.query(`
      INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, endpoint) DO UPDATE
      SET p256dh = $3, auth = $4
      RETURNING *
    `, [
      userId,
      subscription.endpoint,
      subscription.keys.p256dh,
      subscription.keys.auth
    ]);
    
    res.json({
      success: true,
      subscription: result.rows[0],
      message: 'Push notifications enabled successfully'
    });
  } catch (error) {
    console.error('Error subscribing to push notifications:', error);
    res.status(500).json({ error: 'Failed to subscribe to push notifications' });
  }
});

// Unsubscribe from push notifications
router.post('/unsubscribe', authenticateToken, async (req, res) => {
  try {
    const { endpoint } = req.body;
    const userId = req.user.id;
    
    await pool.query(`
      DELETE FROM push_subscriptions
      WHERE user_id = $1 AND endpoint = $2
    `, [userId, endpoint]);
    
    res.json({
      success: true,
      message: 'Push notifications disabled successfully'
    });
  } catch (error) {
    console.error('Error unsubscribing from push notifications:', error);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

// Get VAPID public key
router.get('/vapid-public-key', (req, res) => {
  res.json({
    success: true,
    publicKey: VAPID_PUBLIC_KEY
  });
});

// ============================================================================
// SEND NOTIFICATIONS
// ============================================================================

// Send notification to a specific user
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { userId, title, body, data } = req.body;
    
    // Get user's subscriptions
    const subscriptions = await pool.query(`
      SELECT * FROM push_subscriptions
      WHERE user_id = $1
    `, [userId]);
    
    if (subscriptions.rows.length === 0) {
      return res.json({
        success: false,
        message: 'User has no active push subscriptions'
      });
    }
    
    const payload = JSON.stringify({
      title: title || 'Fleet Tracker',
      body: body || 'You have a new notification',
      icon: '/logo192.png',
      badge: '/logo192.png',
      data: data || {}
    });
    
    const results = [];
    
    // Send to all user's devices
    for (const sub of subscriptions.rows) {
      try {
        const pushSubscription = {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth
          }
        };
        
        const result = await webpush.sendNotification(pushSubscription, payload);
        results.push({ success: true, endpoint: sub.endpoint });
      } catch (error) {
        console.error('Error sending push notification:', error);
        
        // If subscription is invalid, remove it
        if (error.statusCode === 410) {
          await pool.query(`
            DELETE FROM push_subscriptions WHERE id = $1
          `, [sub.id]);
        }
        
        results.push({ success: false, endpoint: sub.endpoint, error: error.message });
      }
    }
    
    res.json({
      success: true,
      results,
      sent: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    });
  } catch (error) {
    console.error('Error sending notifications:', error);
    res.status(500).json({ error: 'Failed to send notifications' });
  }
});

// Send notification to all drivers
router.post('/broadcast/drivers', authenticateToken, async (req, res) => {
  try {
    // Only admin can broadcast
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const { title, body, data } = req.body;
    
    // Get all driver subscriptions
    const subscriptions = await pool.query(`
      SELECT ps.* 
      FROM push_subscriptions ps
      JOIN users u ON ps.user_id = u.id
      WHERE u.role = 'driver'
    `);
    
    const payload = JSON.stringify({
      title: title || 'Fleet Tracker',
      body: body || 'New announcement',
      icon: '/logo192.png',
      badge: '/logo192.png',
      data: data || {}
    });
    
    const results = [];
    
    for (const sub of subscriptions.rows) {
      try {
        const pushSubscription = {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth
          }
        };
        
        await webpush.sendNotification(pushSubscription, payload);
        results.push({ success: true });
      } catch (error) {
        if (error.statusCode === 410) {
          await pool.query('DELETE FROM push_subscriptions WHERE id = $1', [sub.id]);
        }
        results.push({ success: false });
      }
    }
    
    res.json({
      success: true,
      sent: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    });
  } catch (error) {
    console.error('Error broadcasting to drivers:', error);
    res.status(500).json({ error: 'Failed to broadcast' });
  }
});

// ============================================================================
// ORDER EVENT NOTIFICATIONS
// ============================================================================

// Notify driver of new order assignment
export async function notifyDriverNewOrder(driverId, order) {
  try {
    const subscriptions = await pool.query(`
      SELECT * FROM push_subscriptions WHERE user_id = $1
    `, [driverId]);
    
    const payload = JSON.stringify({
      title: '🚚 New Order Assigned!',
      body: `Pickup: ${order.pickup_location}`,
      icon: '/logo192.png',
      badge: '/logo192.png',
      data: {
        orderId: order.id,
        type: 'new_order',
        url: '/driver'
      }
    });
    
    for (const sub of subscriptions.rows) {
      try {
        await webpush.sendNotification({
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth }
        }, payload);
      } catch (error) {
        console.error('Push notification error:', error);
      }
    }
  } catch (error) {
    console.error('Error notifying driver:', error);
  }
}

// Notify customer of order status change
export async function notifyCustomerOrderUpdate(customerId, order, status) {
  try {
    const subscriptions = await pool.query(`
      SELECT * FROM push_subscriptions WHERE user_id = $1
    `, [customerId]);
    
    const statusMessages = {
      assigned: '🚗 Driver assigned to your order',
      picked_up: '📦 Your order has been picked up',
      in_progress: '🚚 Your order is on the way',
      delivered: '✅ Your order has been delivered!'
    };
    
    const payload = JSON.stringify({
      title: 'Order Update',
      body: statusMessages[status] || 'Your order status has changed',
      icon: '/logo192.png',
      badge: '/logo192.png',
      data: {
        orderId: order.id,
        status,
        type: 'order_update',
        url: `/customer/orders/${order.id}`
      }
    });
    
    for (const sub of subscriptions.rows) {
      try {
        await webpush.sendNotification({
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth }
        }, payload);
      } catch (error) {
        console.error('Push notification error:', error);
      }
    }
  } catch (error) {
    console.error('Error notifying customer:', error);
  }
}

export default router;
