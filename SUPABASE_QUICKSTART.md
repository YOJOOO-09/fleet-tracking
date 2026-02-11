# 🚀 Quick Start - Supabase Migration

## ⚡ 3-Step Setup (10 minutes)

### Step 1: Create Supabase Project (2 min)
```bash
1. Go to https://supabase.com
2. Click "New Project"
3. Name: fleet-tracker
4. Password: (choose strong password)
5. Region: (closest to you)
6. Wait 2 minutes for setup
```

### Step 2: Run Migration Script (3 min)
```bash
./migrate-to-supabase.sh
```

The script will:
- ✅ Ask for your Supabase credentials
- ✅ Install packages automatically
- ✅ Update .env files
- ✅ Guide you through schema setup
- ✅ Help populate demo data

### Step 3: Copy Schema to Supabase (5 min)

**In Supabase Dashboard → SQL Editor:**

1. **Run this first** (copy from `server/database/schema.sql`):
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'driver', 'customer')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customers (
  customer_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  address TEXT,
  phone VARCHAR(20)
);

CREATE TABLE drivers (
  driver_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  license_number VARCHAR(50),
  status VARCHAR(50) DEFAULT 'available',
  current_latitude DECIMAL(10, 8),
  current_longitude DECIMAL(11, 8),
  last_location_update TIMESTAMP
);

CREATE TABLE vehicles (
  vehicle_id SERIAL PRIMARY KEY,
  driver_id INTEGER REFERENCES drivers(driver_id) ON DELETE CASCADE,
  vehicle_number VARCHAR(50) NOT NULL,
  vehicle_type VARCHAR(50) NOT NULL,
  capacity INTEGER
);

CREATE TABLE orders (
  order_id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(customer_id),
  driver_id INTEGER REFERENCES drivers(driver_id),
  vehicle_id INTEGER REFERENCES vehicles(vehicle_id),
  pickup_location TEXT NOT NULL,
  dropoff_location TEXT NOT NULL,
  pickup_latitude DECIMAL(10, 8),
  pickup_longitude DECIMAL(11, 8),
  dropoff_latitude DECIMAL(10, 8),
  dropoff_longitude DECIMAL(11, 8),
  status VARCHAR(50) DEFAULT 'pending',
  estimated_delivery_time TIMESTAMP,
  actual_delivery_time TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

2. **Run this second** (copy from `server/database/new-features-schema.sql`):
```sql
CREATE TABLE order_history_hourly (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  hour INTEGER NOT NULL CHECK (hour >= 0 AND hour < 24),
  order_count INTEGER DEFAULT 0,
  avg_delivery_time INTEGER,
  day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week < 7),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(date, hour)
);

CREATE TABLE leaderboard (
  driver_id INTEGER PRIMARY KEY REFERENCES drivers(driver_id),
  total_deliveries INTEGER DEFAULT 0,
  on_time_deliveries INTEGER DEFAULT 0,
  total_distance DECIMAL(10, 2) DEFAULT 0,
  avg_rating DECIMAL(3, 2) DEFAULT 0,
  points INTEGER DEFAULT 0,
  rank INTEGER,
  badges JSONB DEFAULT '[]',
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE achievements (
  achievement_id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  icon VARCHAR(100),
  criteria JSONB NOT NULL,
  points INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE driver_achievements (
  id SERIAL PRIMARY KEY,
  driver_id INTEGER REFERENCES drivers(driver_id),
  achievement_id INTEGER REFERENCES achievements(achievement_id),
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(driver_id, achievement_id)
);

CREATE TABLE customer_reviews (
  review_id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(order_id),
  driver_id INTEGER REFERENCES drivers(driver_id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tracking_links (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(order_id),
  share_token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP,
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE proof_of_delivery (
  pod_id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(order_id) UNIQUE,
  signature TEXT,
  photo TEXT,
  recipient_name VARCHAR(255),
  notes TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE push_subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  endpoint TEXT NOT NULL,
  keys JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  data JSONB,
  read BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Step 4: Populate Demo Data
```bash
node server/create-demo-data.js
```

This creates:
- 📊 744 hours of demand data (31 days)
- 👤 3 demo drivers with stats
- ⭐ 13 customer reviews
- 🏆 5 achievements

---

## ✅ Verification

After setup, verify in Supabase Dashboard:

1. **Database → Tables** should show:
   - users, customers, drivers, vehicles, orders
   - order_history_hourly (744 rows)
   - leaderboard (3 rows)
   - customer_reviews (13 rows)
   - achievements (5 rows)

2. **Test your backend:**
```bash
cd server
npm start
```

3. **Test your frontend:**
```bash
cd client
npm start
```

Visit: http://localhost:3000

---

## 🎯 What Changes?

### Backend Changes:
```javascript
// OLD - Local PostgreSQL
import { pool } from './db.js';
const result = await pool.query('SELECT * FROM orders');

// NEW - Supabase
import { supabase } from './supabase.js';
const { data, error } = await supabase.from('orders').select('*');
```

### Frontend Changes:
```javascript
// OLD - REST API
import axios from 'axios';
const response = await axios.get('http://localhost:5001/api/orders');

// NEW - Direct Supabase (optional)
import { supabase } from './supabaseClient';
const { data, error } = await supabase.from('orders').select('*');
```

---

## 🚀 Benefits You Get

✅ **No Local Database** - Works on any computer
✅ **Cloud Hosted** - Access from anywhere
✅ **Free Tier** - 500MB database, 2GB bandwidth
✅ **Auto Backups** - Daily backups included
✅ **Real-time** - WebSocket subscriptions built-in
✅ **Dashboard** - Visual SQL editor and table viewer
✅ **Fast** - Global CDN and edge functions

---

## 🎊 Next Steps

1. ✅ Complete migration (follow steps above)
2. 🧪 Test all features work
3. 🚀 Deploy frontend to Vercel:
   ```bash
   cd client
   npm install -g vercel
   vercel
   ```
4. 🌐 Get your live URL (e.g., `https://fleet-tracker.vercel.app`)
5. 🎉 Share your project!

---

## 📚 Need Help?

- **Supabase Docs**: https://supabase.com/docs
- **Migration Guide**: See `SUPABASE_MIGRATION.md` for detailed conversion
- **Code Examples**: See `server/src/routes/predictions.supabase.example.js`

---

**Total Time: 10-30 minutes** ⏱️

Let's make your project cloud-based! 🚀
