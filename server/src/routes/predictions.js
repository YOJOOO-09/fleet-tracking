import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// ============================================================================
// AI DEMAND PREDICTION ENGINE
// ============================================================================

// Helper function to calculate moving average
function calculateMovingAverage(data, window = 7) {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - window + 1);
    const subset = data.slice(start, i + 1);
    const avg = subset.reduce((sum, val) => sum + val, 0) / subset.length;
    result.push(avg);
  }
  return result;
}

// Helper function to detect seasonal patterns
function detectSeasonalPattern(hourlyData) {
  const hourlyAverage = new Array(24).fill(0);
  const hourlyCount = new Array(24).fill(0);
  
  hourlyData.forEach(record => {
    hourlyAverage[record.hour] += record.order_count;
    hourlyCount[record.hour]++;
  });
  
  return hourlyAverage.map((sum, hour) => ({
    hour,
    avgOrders: hourlyCount[hour] > 0 ? sum / hourlyCount[hour] : 0
  }));
}

// Helper function to calculate day-of-week patterns
function calculateDayPattern(data) {
  const dayAverage = new Array(7).fill(0);
  const dayCount = new Array(7).fill(0);
  
  data.forEach(record => {
    dayAverage[record.day_of_week] += record.order_count;
    dayCount[record.day_of_week]++;
  });
  
  return dayAverage.map((sum, day) => ({
    day,
    avgOrders: dayCount[day] > 0 ? sum / dayCount[day] : 0
  }));
}

// ============================================================================
// PREDICTION ENDPOINTS
// ============================================================================

// Get demand prediction for next 24 hours
router.get('/predict/demand', authenticateToken, async (req, res) => {
  try {
    const { date = new Date().toISOString().split('T')[0] } = req.query;
    
    // Get historical data (last 30 days)
    const historyResult = await pool.query(`
      SELECT 
        date,
        hour,
        order_count,
        day_of_week,
        is_weekend
      FROM order_history_hourly
      WHERE date >= CURRENT_DATE - INTERVAL '30 days'
      ORDER BY date, hour
    `);
    
    const historicalData = historyResult.rows;
    
    if (historicalData.length === 0) {
      // Generate mock data for demo
      const mockPredictions = [];
      for (let hour = 0; hour < 24; hour++) {
        const baseOrders = Math.floor(Math.random() * 20) + 10;
        mockPredictions.push({
          hour,
          predictedOrders: baseOrders,
          confidence: 85,
          recommendedDrivers: Math.ceil(baseOrders / 3)
        });
      }
      
      return res.json({
        success: true,
        predictions: mockPredictions,
        date,
        message: 'Using demo data - real predictions will be available after collecting historical data'
      });
    }
    
    // Calculate seasonal patterns
    const seasonalPattern = detectSeasonalPattern(historicalData);
    const dayPattern = calculateDayPattern(historicalData);
    
    // Generate predictions for next 24 hours
    const predictions = [];
    const targetDate = new Date(date);
    const targetDayOfWeek = targetDate.getDay();
    const isWeekend = targetDayOfWeek === 0 || targetDayOfWeek === 6;
    
    for (let hour = 0; hour < 24; hour++) {
      // Get historical average for this hour
      const hourlyAvg = seasonalPattern[hour].avgOrders;
      
      // Get day-of-week pattern
      const dayFactor = dayPattern[targetDayOfWeek].avgOrders / 
                       (dayPattern.reduce((sum, d) => sum + d.avgOrders, 0) / 7);
      
      // Weekend adjustment
      const weekendFactor = isWeekend ? 1.2 : 1.0;
      
      // Calculate prediction
      let predictedOrders = Math.round(hourlyAvg * dayFactor * weekendFactor);
      
      // Add some randomness for realism (±10%)
      predictedOrders = Math.max(0, Math.round(
        predictedOrders * (0.9 + Math.random() * 0.2)
      ));
      
      // Calculate confidence (based on data availability)
      const dataPointsForHour = historicalData.filter(d => d.hour === hour).length;
      const confidence = Math.min(95, Math.round((dataPointsForHour / 30) * 100));
      
      // Recommend drivers (1 driver per 3 orders)
      const recommendedDrivers = Math.ceil(predictedOrders / 3);
      
      predictions.push({
        hour,
        predictedOrders,
        confidence,
        recommendedDrivers,
        isPeakHour: predictedOrders > hourlyAvg * 1.5
      });
      
      // Store prediction in database
      await pool.query(`
        INSERT INTO demand_predictions (prediction_date, prediction_hour, predicted_orders, confidence_score, recommended_drivers)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (prediction_date, prediction_hour) 
        DO UPDATE SET 
          predicted_orders = $3,
          confidence_score = $4,
          recommended_drivers = $5
      `, [date, hour, predictedOrders, confidence, recommendedDrivers]);
    }
    
    res.json({
      success: true,
      predictions,
      date,
      stats: {
        totalPredictedOrders: predictions.reduce((sum, p) => sum + p.predictedOrders, 0),
        peakHour: predictions.reduce((max, p) => p.predictedOrders > max.predictedOrders ? p : max),
        avgConfidence: Math.round(predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length)
      }
    });
  } catch (error) {
    console.error('Error generating predictions:', error);
    res.status(500).json({ error: 'Failed to generate predictions' });
  }
});

// Get historical demand data
router.get('/history/demand', authenticateToken, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    
    const result = await pool.query(`
      SELECT 
        date,
        hour,
        order_count,
        day_of_week,
        is_weekend
      FROM order_history_hourly
      WHERE date >= CURRENT_DATE - INTERVAL '${days} days'
      ORDER BY date DESC, hour DESC
      LIMIT 168
    `);
    
    // Group by date
    const groupedData = {};
    result.rows.forEach(row => {
      const dateKey = row.date.toISOString().split('T')[0];
      if (!groupedData[dateKey]) {
        groupedData[dateKey] = [];
      }
      groupedData[dateKey].push(row);
    });
    
    res.json({
      success: true,
      history: result.rows,
      groupedByDate: groupedData,
      totalDays: Object.keys(groupedData).length
    });
  } catch (error) {
    console.error('Error fetching demand history:', error);
    res.status(500).json({ error: 'Failed to fetch demand history' });
  }
});

// Get demand insights and analytics
router.get('/insights/demand', authenticateToken, async (req, res) => {
  try {
    // Get hourly average
    const hourlyResult = await pool.query(`
      SELECT 
        hour,
        AVG(order_count)::INTEGER as avg_orders,
        MAX(order_count) as peak_orders,
        COUNT(*) as sample_size
      FROM order_history_hourly
      WHERE date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY hour
      ORDER BY hour
    `);
    
    // Get day-of-week average
    const dayResult = await pool.query(`
      SELECT 
        day_of_week,
        AVG(order_count)::INTEGER as avg_orders,
        SUM(order_count) as total_orders
      FROM order_history_hourly
      WHERE date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY day_of_week
      ORDER BY day_of_week
    `);
    
    // Get weekend vs weekday
    const weekendResult = await pool.query(`
      SELECT 
        is_weekend,
        AVG(order_count)::INTEGER as avg_orders,
        SUM(order_count) as total_orders
      FROM order_history_hourly
      WHERE date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY is_weekend
    `);
    
    // Identify peak hours
    const peakHours = hourlyResult.rows
      .sort((a, b) => b.avg_orders - a.avg_orders)
      .slice(0, 3)
      .map(h => h.hour);
    
    // Identify slowest hours
    const slowHours = hourlyResult.rows
      .sort((a, b) => a.avg_orders - b.avg_orders)
      .slice(0, 3)
      .map(h => h.hour);
    
    res.json({
      success: true,
      insights: {
        hourlyPattern: hourlyResult.rows,
        dayOfWeekPattern: dayResult.rows,
        weekendVsWeekday: weekendResult.rows,
        peakHours,
        slowHours,
        recommendations: {
          bestTimeToWork: `${peakHours[0]}:00 - ${peakHours[0] + 2}:00`,
          driverAllocation: `Increase staff during hours: ${peakHours.join(', ')}`
        }
      }
    });
  } catch (error) {
    console.error('Error fetching insights:', error);
    res.status(500).json({ error: 'Failed to fetch insights' });
  }
});

// Manually update order history (for testing)
router.post('/history/update', authenticateToken, async (req, res) => {
  try {
    // Count today's orders by hour
    const result = await pool.query(`
      INSERT INTO order_history_hourly (
        date,
        hour,
        order_count,
        day_of_week,
        is_weekend
      )
      SELECT 
        DATE(created_at) as date,
        EXTRACT(HOUR FROM created_at)::INTEGER as hour,
        COUNT(*) as order_count,
        EXTRACT(DOW FROM created_at)::INTEGER as day_of_week,
        EXTRACT(DOW FROM created_at)::INTEGER IN (0, 6) as is_weekend
      FROM orders
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(created_at), EXTRACT(HOUR FROM created_at), EXTRACT(DOW FROM created_at)
      ON CONFLICT (date, hour)
      DO UPDATE SET order_count = EXCLUDED.order_count
      RETURNING *
    `);
    
    res.json({
      success: true,
      message: 'Order history updated successfully',
      recordsUpdated: result.rows.length
    });
  } catch (error) {
    console.error('Error updating history:', error);
    res.status(500).json({ error: 'Failed to update history' });
  }
});

export default router;
