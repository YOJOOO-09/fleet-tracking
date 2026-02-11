import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// ============================================================================
// LEADERBOARD ENDPOINTS
// ============================================================================

// Get global leaderboard
router.get('/leaderboard', authenticateToken, async (req, res) => {
  try {
    const { period = 'all', limit = 10 } = req.query;
    
    let orderBy = 'total_points';
    if (period === 'weekly') orderBy = 'weekly_points';
    if (period === 'monthly') orderBy = 'monthly_points';
    
    const result = await pool.query(`
      SELECT 
        l.driver_id,
        u.name,
        u.email,
        l.total_points,
        l.weekly_points,
        l.monthly_points,
        l.total_deliveries,
        l.perfect_deliveries,
        l.streak_days,
        l.rating,
        ROW_NUMBER() OVER (ORDER BY l.${orderBy} DESC) as rank
      FROM leaderboard l
      JOIN users u ON l.driver_id = u.id
      WHERE u.role = 'driver'
      ORDER BY l.${orderBy} DESC
      LIMIT $1
    `, [limit]);
    
    res.json({
      success: true,
      leaderboard: result.rows,
      period
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// Get driver's leaderboard stats
router.get('/leaderboard/driver/:driverId', authenticateToken, async (req, res) => {
  try {
    const { driverId } = req.params;
    
    const result = await pool.query(`
      SELECT 
        l.*,
        u.name,
        u.email,
        (SELECT COUNT(*) + 1 FROM leaderboard WHERE total_points > l.total_points) as global_rank,
        (SELECT COUNT(*) + 1 FROM leaderboard WHERE weekly_points > l.weekly_points) as weekly_rank,
        (SELECT COUNT(*) + 1 FROM leaderboard WHERE monthly_points > l.monthly_points) as monthly_rank
      FROM leaderboard l
      JOIN users u ON l.driver_id = u.id
      WHERE l.driver_id = $1
    `, [driverId]);
    
    if (result.rows.length === 0) {
      // Create initial leaderboard entry
      await pool.query(`
        INSERT INTO leaderboard (driver_id)
        VALUES ($1)
        ON CONFLICT (driver_id) DO NOTHING
      `, [driverId]);
      
      return res.json({
        success: true,
        stats: {
          driver_id: driverId,
          total_points: 0,
          weekly_points: 0,
          monthly_points: 0,
          total_deliveries: 0,
          perfect_deliveries: 0,
          streak_days: 0,
          rating: 5.00,
          global_rank: 0,
          weekly_rank: 0,
          monthly_rank: 0
        }
      });
    }
    
    res.json({
      success: true,
      stats: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching driver stats:', error);
    res.status(500).json({ error: 'Failed to fetch driver stats' });
  }
});

// ============================================================================
// ACHIEVEMENTS ENDPOINTS
// ============================================================================

// Get driver achievements
router.get('/achievements/driver/:driverId', authenticateToken, async (req, res) => {
  try {
    const { driverId } = req.params;
    
    const result = await pool.query(`
      SELECT 
        a.*,
        ad.description,
        ad.icon
      FROM achievements a
      JOIN achievement_definitions ad ON a.achievement_type = ad.type
      WHERE a.driver_id = $1
      ORDER BY a.earned_at DESC
    `, [driverId]);
    
    res.json({
      success: true,
      achievements: result.rows
    });
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ error: 'Failed to fetch achievements' });
  }
});

// Get available achievements
router.get('/achievements/available', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM achievement_definitions
      ORDER BY points ASC
    `);
    
    res.json({
      success: true,
      achievements: result.rows
    });
  } catch (error) {
    console.error('Error fetching available achievements:', error);
    res.status(500).json({ error: 'Failed to fetch achievements' });
  }
});

// Check and award achievements for a driver
router.post('/achievements/check/:driverId', authenticateToken, async (req, res) => {
  try {
    const { driverId } = req.params;
    
    // Get driver stats
    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) as total_deliveries,
        COUNT(*) FILTER (WHERE DATE(updated_at) = CURRENT_DATE) as today_deliveries,
        COALESCE(AVG(CASE WHEN rating >= 5.0 THEN 1 ELSE 0 END), 0) as perfect_rate
      FROM orders
      WHERE driver_id = $1 AND status = 'delivered'
    `, [driverId]);
    
    const stats = statsResult.rows[0];
    const newAchievements = [];
    
    // Check delivery milestones
    const deliveryMilestones = [
      { count: 1, type: 'first_delivery' },
      { count: 10, type: 'deliveries_10' },
      { count: 50, type: 'deliveries_50' },
      { count: 100, type: 'deliveries_100' },
      { count: 500, type: 'deliveries_500' }
    ];
    
    for (const milestone of deliveryMilestones) {
      if (stats.total_deliveries >= milestone.count) {
        const achievementResult = await pool.query(`
          SELECT * FROM achievement_definitions WHERE type = $1
        `, [milestone.type]);
        
        if (achievementResult.rows.length > 0) {
          const achievement = achievementResult.rows[0];
          
          // Try to award achievement
          const insertResult = await pool.query(`
            INSERT INTO achievements (driver_id, achievement_type, achievement_name, points, icon)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (driver_id, achievement_type) DO NOTHING
            RETURNING *
          `, [driverId, achievement.type, achievement.name, achievement.points, achievement.icon]);
          
          if (insertResult.rows.length > 0) {
            newAchievements.push(insertResult.rows[0]);
            
            // Add points to leaderboard
            await pool.query(`
              UPDATE leaderboard
              SET total_points = total_points + $1
              WHERE driver_id = $2
            `, [achievement.points, driverId]);
          }
        }
      }
    }
    
    // Check speed demon (20 deliveries in one day)
    if (stats.today_deliveries >= 20) {
      const achievement = await pool.query(`
        SELECT * FROM achievement_definitions WHERE type = 'speed_demon'
      `);
      
      if (achievement.rows.length > 0) {
        const ach = achievement.rows[0];
        const insertResult = await pool.query(`
          INSERT INTO achievements (driver_id, achievement_type, achievement_name, points, icon)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (driver_id, achievement_type) DO NOTHING
          RETURNING *
        `, [driverId, ach.type, ach.name, ach.points, ach.icon]);
        
        if (insertResult.rows.length > 0) {
          newAchievements.push(insertResult.rows[0]);
          await pool.query(`
            UPDATE leaderboard SET total_points = total_points + $1
            WHERE driver_id = $2
          `, [ach.points, driverId]);
        }
      }
    }
    
    res.json({
      success: true,
      newAchievements,
      stats
    });
  } catch (error) {
    console.error('Error checking achievements:', error);
    res.status(500).json({ error: 'Failed to check achievements' });
  }
});

// ============================================================================
// DRIVER RATINGS
// ============================================================================

// Submit rating for a driver
router.post('/rating', authenticateToken, async (req, res) => {
  try {
    const { orderId, driverId, rating, comment } = req.body;
    const customerId = req.user.id;
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    const result = await pool.query(`
      INSERT INTO driver_reviews (order_id, driver_id, customer_id, rating, comment)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (order_id) DO UPDATE
      SET rating = $4, comment = $5
      RETURNING *
    `, [orderId, driverId, customerId, rating, comment]);
    
    // Update driver's average rating in leaderboard
    const avgResult = await pool.query(`
      SELECT AVG(rating)::DECIMAL(3,2) as avg_rating
      FROM driver_reviews
      WHERE driver_id = $1
    `, [driverId]);
    
    await pool.query(`
      UPDATE leaderboard
      SET rating = $1
      WHERE driver_id = $2
    `, [avgResult.rows[0].avg_rating, driverId]);
    
    res.json({
      success: true,
      review: result.rows[0]
    });
  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ error: 'Failed to submit rating' });
  }
});

// Get driver reviews
router.get('/rating/driver/:driverId', authenticateToken, async (req, res) => {
  try {
    const { driverId } = req.params;
    
    const result = await pool.query(`
      SELECT 
        r.*,
        u.name as customer_name
      FROM driver_reviews r
      JOIN users u ON r.customer_id = u.id
      WHERE r.driver_id = $1
      ORDER BY r.created_at DESC
      LIMIT 20
    `, [driverId]);
    
    const avgResult = await pool.query(`
      SELECT 
        AVG(rating)::DECIMAL(3,2) as avg_rating,
        COUNT(*) as total_reviews
      FROM driver_reviews
      WHERE driver_id = $1
    `, [driverId]);
    
    res.json({
      success: true,
      reviews: result.rows,
      stats: avgResult.rows[0]
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

export default router;
