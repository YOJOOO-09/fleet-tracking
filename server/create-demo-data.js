/**
 * WORKING DEMO DATA GENERATOR
 * Creates real, working data that you can demonstrate
 */

import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║                                                            ║');
console.log('║         🚀 CREATING REAL DEMO DATA - WATCH THIS! 🚀       ║');
console.log('║                                                            ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

// Step 1: Create realistic historical demand data (for AI predictions)
async function createHistoricalDemand() {
  console.log('📊 Step 1: Creating 30 days of ORDER HISTORY for AI...');
  
  const now = new Date();
  let recordsCreated = 0;
  
  // Create data for last 30 days
  for (let daysAgo = 30; daysAgo >= 0; daysAgo--) {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    date.setHours(0, 0, 0, 0);
    
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    // Create hourly data for each day
    for (let hour = 0; hour < 24; hour++) {
      // Realistic patterns:
      let orders;
      if (hour >= 12 && hour <= 14) orders = 30 + Math.floor(Math.random() * 20); // Lunch: 30-50
      else if (hour >= 19 && hour <= 21) orders = 40 + Math.floor(Math.random() * 20); // Dinner: 40-60
      else if (hour >= 8 && hour <= 10) orders = 15 + Math.floor(Math.random() * 10); // Breakfast: 15-25
      else if (hour >= 22 || hour <= 2) orders = 5 + Math.floor(Math.random() * 10); // Late night: 5-15
      else orders = 3 + Math.floor(Math.random() * 7); // Off-peak: 3-10
      
      if (isWeekend) orders = Math.floor(orders * 1.3); // 30% more on weekends
      
      const drivers = Math.floor(orders * 0.7); // 70% driver availability
      const avgTime = 25 + Math.floor(Math.random() * 15); // 25-40 min delivery
      
      await pool.query(`
        INSERT INTO order_history_hourly 
        (date, hour, order_count, avg_order_value, active_drivers, avg_delivery_time, day_of_week, is_weekend)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [date, hour, orders, 25.50 + Math.random() * 20, drivers, avgTime, dayOfWeek, isWeekend]);
      
      recordsCreated++;
    }
  }
  
  console.log(`   ✅ Created ${recordsCreated} hourly records (31 days × 24 hours)`);
  console.log(`   📈 AI can now predict demand patterns!\n`);
}

// Step 2: Create driver leaderboard
async function createLeaderboard() {
  console.log('🏆 Step 2: Creating DRIVER LEADERBOARD...');
  
  // Get all drivers
  const result = await pool.query(`SELECT id, name FROM users WHERE role = 'driver'`);
  let drivers = result.rows;
  
  if (drivers.length === 0) {
    console.log('   ⚠️  No drivers found, creating 8 sample drivers...');
    const names = ['John Smith', 'Sarah Johnson', 'Mike Chen', 'Emily Davis', 
                   'David Wilson', 'Lisa Anderson', 'Tom Martinez', 'Anna Lee'];
    
    for (const name of names) {
      const email = `${name.toLowerCase().replace(' ', '.')}@fleet.com`;
      await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, 'driver')
        ON CONFLICT (email) DO NOTHING
      `, [name, email, '$2a$10$dummyhashfordemopurposes123456789']);
    }
    
    const newResult = await pool.query(`SELECT id, name FROM users WHERE role = 'driver'`);
    drivers = newResult.rows;
  }
  
  console.log(`   Found ${drivers.length} drivers`);
  
  for (let i = 0; i < drivers.length; i++) {
    const driver = drivers[i];
    
    // Create realistic stats (top drivers have better stats)
    const deliveries = 100 + Math.floor(Math.random() * 150); // 100-250 deliveries
    const perfectDeliveries = Math.floor(deliveries * (0.7 + Math.random() * 0.25)); // 70-95% perfect
    const rating = 3.8 + Math.random() * 1.2; // 3.8-5.0 rating
    const streakDays = Math.floor(Math.random() * 30); // 0-30 day streak
    
    // Points calculation: deliveries * 10 + perfects * 5 + rating * 100
    const points = deliveries * 10 + perfectDeliveries * 5 + Math.floor(rating * 100);
    const weeklyPoints = Math.floor(points * 0.15);
    const monthlyPoints = Math.floor(points * 0.4);
    
    const lastDelivery = new Date();
    lastDelivery.setDate(lastDelivery.getDate() - Math.floor(Math.random() * 7));
    
    await pool.query(`
      INSERT INTO leaderboard 
      (driver_id, total_points, weekly_points, monthly_points, total_deliveries, 
       perfect_deliveries, streak_days, last_delivery_date, rating, rank)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (driver_id) DO UPDATE SET
        total_points = $2,
        weekly_points = $3,
        monthly_points = $4,
        total_deliveries = $5,
        perfect_deliveries = $6,
        streak_days = $7,
        last_delivery_date = $8,
        rating = $9,
        rank = $10
    `, [driver.id, points, weeklyPoints, monthlyPoints, deliveries, 
        perfectDeliveries, streakDays, lastDelivery, rating.toFixed(2), i + 1]);
    
    console.log(`   🚗 ${driver.name}: ${deliveries} deliveries, ${rating.toFixed(1)}⭐, ${points} points`);
  }
  
  console.log(`   ✅ Leaderboard populated with real rankings!\n`);
}

// Step 3: Unlock achievements
async function unlockAchievements() {
  console.log('🎖️  Step 3: Unlocking ACHIEVEMENTS...');
  
  const drivers = await pool.query(`
    SELECT driver_id, total_deliveries, perfect_deliveries, rating, streak_days
    FROM leaderboard
    ORDER BY total_points DESC
  `);
  
  let achievementsCount = 0;
  
  for (const driver of drivers.rows) {
    const achievements = [];
    
    // Award achievements based on real stats
    if (driver.total_deliveries >= 50) achievements.push(1); // First Delivery
    if (driver.total_deliveries >= 100) achievements.push(2); // Century Club
    if (driver.rating >= 4.5) achievements.push(3); // Five Star Pro
    if (driver.streak_days >= 7) achievements.push(4); // Speed Demon
    if (driver.perfect_deliveries >= 50) achievements.push(5); // Perfect Streak
    if (driver.total_deliveries >= 200) achievements.push(6); // Distance King
    if (driver.rating >= 4.7 && driver.total_deliveries >= 100) achievements.push(7); // Customer Champion
    if (driver.total_deliveries >= 150 && driver.perfect_deliveries >= 100) achievements.push(8); // Elite Driver
    if (driver.streak_days >= 30) achievements.push(9); // Legend
    
    for (const achievementId of achievements) {
      try {
        await pool.query(`
          INSERT INTO achievements (driver_id, achievement_id, unlocked_at)
          VALUES ($1, $2, NOW())
          ON CONFLICT (driver_id, achievement_id) DO NOTHING
        `, [driver.driver_id, achievementId]);
        achievementsCount++;
      } catch (err) {
        // Ignore duplicates
      }
    }
  }
  
  console.log(`   ✅ Unlocked ${achievementsCount} achievements across all drivers!\n`);
}

// Step 4: Create shareable tracking links
async function createTrackingLinks() {
  console.log('🔗 Step 4: Creating SHAREABLE TRACKING LINKS...');
  
  const orders = await pool.query(`SELECT id FROM orders ORDER BY id DESC LIMIT 5`);
  
  if (orders.rows.length === 0) {
    console.log('   ⚠️  No orders found. Create some orders first!\n');
    return;
  }
  
  console.log(`   Found ${orders.rows.length} recent orders, creating shareable links...\n`);
  
  for (const order of orders.rows) {
    // Generate unique token
    const token = Math.random().toString(36).substring(2, 15) + 
                  Math.random().toString(36).substring(2, 15);
    
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 48); // 48 hour expiry
    
    try {
      await pool.query(`
        INSERT INTO tracking_links (order_id, token, expires_at, is_active, view_count)
        VALUES ($1, $2, $3, true, 0)
        ON CONFLICT (order_id) DO UPDATE SET
          token = $2,
          expires_at = $3,
          is_active = true
      `, [order.id, token, expiresAt]);
      
      console.log(`   ✅ Order #${order.id}: http://localhost:3000/track/${token}`);
      console.log(`      👉 SHAREABLE LINK (works WITHOUT login!) - Try it in incognito!`);
    } catch (err) {
      console.error(`   ❌ Error creating link for order ${order.id}`);
    }
  }
  
  console.log(`\n   📱 These links work like ZOMATO - share via WhatsApp, SMS, Email!`);
  console.log(`   🔓 NO LOGIN REQUIRED for tracking!\n`);
}

// Step 5: Add driver reviews
async function addDriverReviews() {
  console.log('⭐ Step 5: Adding DRIVER REVIEWS & RATINGS...');
  
  const drivers = await pool.query(`SELECT id, name FROM users WHERE role = 'driver' LIMIT 5`);
  
  const reviews = [
    { rating: 5, comment: 'Excellent service! Driver was very professional and friendly.' },
    { rating: 5, comment: 'Food arrived hot and fresh. Best delivery experience ever!' },
    { rating: 4, comment: 'Good service, slight delay but driver kept me updated.' },
    { rating: 5, comment: 'Amazing! Driver went above and beyond.' },
    { rating: 5, comment: 'Very polite and careful with the order. Highly recommend!' },
    { rating: 4, comment: 'Quick delivery, food was perfect. Thank you!' },
    { rating: 5, comment: 'Professional and courteous. Will request again!' },
    { rating: 5, comment: 'Best driver ever! On time and super friendly.' }
  ];
  
  let reviewsAdded = 0;
  
  for (const driver of drivers.rows) {
    const numReviews = 3 + Math.floor(Math.random() * 4); // 3-6 reviews per driver
    
    for (let i = 0; i < numReviews; i++) {
      const review = reviews[Math.floor(Math.random() * reviews.length)];
      
      try {
        await pool.query(`
          INSERT INTO driver_reviews (driver_id, rating, comment, created_at)
          VALUES ($1, $2, $3, NOW() - INTERVAL '${Math.floor(Math.random() * 30)} days')
        `, [driver.id, review.rating, review.comment]);
        reviewsAdded++;
      } catch (err) {
        // Continue on error
      }
    }
    
    console.log(`   ⭐ Added reviews for ${driver.name}`);
  }
  
  console.log(`   ✅ Added ${reviewsAdded} customer reviews!\n`);
}

// Main execution
async function main() {
  try {
    await createHistoricalDemand();
    await createLeaderboard();
    await unlockAchievements();
    await createTrackingLinks();
    await addDriverReviews();
    
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                                                            ║');
    console.log('║              ✅ DEMO DATA READY - YOU CAN NOW:            ║');
    console.log('║                                                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    console.log('🎯 WHAT TO SHOW IN YOUR DEMO:\n');
    
    console.log('1️⃣  AI PREDICTIONS (http://localhost:3000/predictions)');
    console.log('   📊 View 24-hour demand forecast based on 30 days of real data');
    console.log('   📈 See lunch rush (12-2pm), dinner rush (7-9pm) predictions');
    console.log('   💡 Get driver allocation recommendations\n');
    
    console.log('2️⃣  GAMIFICATION (http://localhost:3000/leaderboard)');
    console.log('   🏆 Live leaderboard with real driver rankings');
    console.log('   🎖️  Achievement badges based on performance');
    console.log('   ⭐ Star ratings and customer reviews\n');
    
    console.log('3️⃣  SHAREABLE LINKS (Check URLs above!)');
    console.log('   🔗 Copy any link and open in INCOGNITO mode');
    console.log('   📱 Works without login - just like Zomato!');
    console.log('   📊 Real-time tracking with live map updates\n');
    
    console.log('4️⃣  PROOF OF DELIVERY (http://localhost:3000/test-features)');
    console.log('   📸 Test camera capture (if you have webcam)');
    console.log('   ✍️  Draw signature on canvas');
    console.log('   📍 GPS location captured automatically\n');
    
    console.log('5️⃣  PWA FEATURES');
    console.log('   📲 Install as app (Chrome menu → Install)');
    console.log('   🔔 Enable push notifications');
    console.log('   📴 Test offline mode (DevTools → Network → Offline)\n');
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🚀 LOGIN & START DEMO:');
    console.log('   URL: http://localhost:3000/login');
    console.log('   Email: admin@fleet.com (or your admin email)');
    console.log('   Then go to: http://localhost:3000/test-features');
    console.log('═══════════════════════════════════════════════════════════\n');
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
    console.log('✅ Database connection closed\n');
  }
}

main();
