// EXAMPLE: Converting predictions route to use Supabase

import express from 'express';
import { supabase, isSupabaseEnabled } from '../supabase.js';
import { pool } from '../db.js'; // Fallback to PostgreSQL

const router = express.Router();

// GET /api/predictions - Get demand predictions for next 24 hours
router.get('/', async (req, res) => {
  try {
    if (isSupabaseEnabled()) {
      // Supabase version
      const { data: historicalData, error } = await supabase
        .from('order_history_hourly')
        .select('*')
        .order('date', { ascending: false })
        .order('hour', { ascending: false })
        .limit(24 * 7); // Last 7 days

      if (error) throw error;

      // Calculate predictions from historical data
      const predictions = calculatePredictions(historicalData);

      res.json({
        predictions: predictions.hourly,
        stats: {
          totalPredictedOrders: predictions.total,
          peakHour: predictions.peak
        }
      });
    } else {
      // Original PostgreSQL version
      const result = await pool.query(`
        SELECT * FROM order_history_hourly
        ORDER BY date DESC, hour DESC
        LIMIT ${24 * 7}
      `);

      const predictions = calculatePredictions(result.rows);

      res.json({
        predictions: predictions.hourly,
        stats: {
          totalPredictedOrders: predictions.total,
          peakHour: predictions.peak
        }
      });
    }
  } catch (error) {
    console.error('Error fetching predictions:', error);
    res.status(500).json({ error: 'Failed to fetch predictions' });
  }
});

// Shared calculation logic (works with both Supabase and PostgreSQL)
function calculatePredictions(historicalData) {
  const now = new Date();
  const currentHour = now.getHours();
  const predictions = [];

  for (let i = 0; i < 24; i++) {
    const targetHour = (currentHour + i) % 24;

    // Filter historical data for this hour
    const hourData = historicalData.filter(row => row.hour === targetHour);

    if (hourData.length === 0) {
      predictions.push({
        hour: targetHour,
        predictedOrders: 0,
        confidence: 0,
        recommendedDrivers: 0
      });
      continue;
    }

    // Calculate moving average
    const recentData = hourData.slice(0, 7); // Last 7 days
    const avgOrders = Math.round(
      recentData.reduce((sum, row) => sum + row.order_count, 0) / recentData.length
    );

    // Weekend adjustment
    const isWeekend = [0, 6].includes((now.getDay() + Math.floor(i / 24)) % 7);
    const adjustedOrders = isWeekend ? Math.round(avgOrders * 1.3) : avgOrders;

    // Confidence based on data consistency
    const stdDev = calculateStdDev(recentData.map(r => r.order_count));
    const confidence = Math.max(50, Math.min(95, 100 - stdDev * 2));

    predictions.push({
      hour: targetHour,
      predictedOrders: adjustedOrders,
      confidence: Math.round(confidence),
      recommendedDrivers: Math.ceil(adjustedOrders / 3) // 3 orders per driver
    });
  }

  const totalPredictedOrders = predictions.reduce((sum, p) => sum + p.predictedOrders, 0);
  const peakHour = predictions.reduce((max, p) =>
    p.predictedOrders > max.predictedOrders ? p : max,
    predictions[0]
  );

  return {
    hourly: predictions,
    total: totalPredictedOrders,
    peak: peakHour
  };
}

function calculateStdDev(values) {
  const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squareDiffs = values.map(value => Math.pow(value - avg, 2));
  const avgSquareDiff = squareDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  return Math.sqrt(avgSquareDiff);
}

export default router;
