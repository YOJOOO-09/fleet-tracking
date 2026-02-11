# 🚚 Fleet Tracker - Real-Time Vehicle Tracking System

A full-stack real-time fleet tracking application with WebSocket-based live location updates, route optimization, and comprehensive admin dashboard.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **PostgreSQL** (v14 or higher) - [Download](https://www.postgresql.org/download/)
- **Redis** (v6 or higher) - [Download](https://redis.io/download)

## 🚀 Getting Started

### Step 1: Clone and Install Dependencies

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Install nodemon globally (optional, for development)
npm install -g nodemon
```

### Step 2: Set Up PostgreSQL Database

```bash
# Start PostgreSQL (macOS with Homebrew)
brew services start postgresql@14

# Or manually
pg_ctl -D /usr/local/var/postgres start

# Create database
createdb fleet_tracker

# Verify connection
psql fleet_tracker
# Type \q to quit
```

### Step 3: Set Up Redis

```bash
# Start Redis (macOS with Homebrew)
brew services start redis

# Or manually
redis-server

# Verify Redis is running
redis-cli ping
# Should return: PONG
```

### Step 4: Configure Environment Variables

The `.env` file is already configured with default values:

```properties
PORT=5000
DATABASE_URL=postgresql://localhost:5432/fleet_tracker
REDIS_URL=redis://localhost:6379
CLIENT_URL=http://localhost:3000
```

**Important:** If your PostgreSQL has a password, update the `DATABASE_URL`:
```
DATABASE_URL=postgresql://username:password@localhost:5432/fleet_tracker
```

### Step 5: Initialize Database Schema

```bash
# Run the database setup script
npm run setup-db
```

This will:
- Create all necessary tables (users, vehicles, orders, location_history, etc.)
- Set up indexes for performance
- Insert sample data for testing

### Step 6: Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Or production mode
npm start
```

You should see:
```
✅ Connected to Redis
PostgreSQL connected
🚀 Server running on port 5000
📡 WebSocket server ready
🔗 Health check: http://localhost:5000/health
```

### Step 7: Test the API

Open your browser or use curl:

```bash
# Health check
curl http://localhost:5000/health

# Get all orders
curl http://localhost:5000/api/orders

# Get all drivers
curl http://localhost:5000/api/drivers

# Get all vehicles
curl http://localhost:5000/api/vehicles
```

## 📡 WebSocket Testing

You can test WebSocket connections using the browser console or a tool like Socket.io client.

### Test Driver Location Updates

```javascript
// Open browser console and run:
const socket = io('http://localhost:5000/driver');

socket.on('connect', () => {
  console.log('Connected!');
  
  // Authenticate as driver
  socket.emit('driver:authenticate', { driverId: 2 });
  
  // Send location update
  socket.emit('location:update', {
    driverId: 2,
    latitude: 12.9716,
    longitude: 77.5946,
    speed: 45,
    heading: 90,
    orderId: 1
  });
});
```

### Test Admin Dashboard

```javascript
const socket = io('http://localhost:5000/admin');

socket.on('connect', () => {
  console.log('Admin connected!');
  
  // Request all drivers
  socket.emit('request:all:drivers');
});

socket.on('drivers:data', (data) => {
  console.log('All drivers:', data);
});

socket.on('driver:location:updated', (data) => {
  console.log('Driver location updated:', data);
});
```

## 📁 Project Structure

```
server/
├── database/
│   └── schema.sql          # Database schema
├── src/
│   ├── routes/
│   │   ├── orders.js       # Order management APIs
│   │   ├── drivers.js      # Driver management APIs
│   │   └── vehicles.js     # Vehicle management APIs
│   ├── db.js               # PostgreSQL connection
│   ├── redis.js            # Redis connection
│   ├── index.js            # Main server with WebSockets
│   └── setup-db.js         # Database setup script
├── .env                    # Environment variables
└── package.json
```

## 🗄️ Database Schema

### Tables

1. **users** - Stores drivers, admins, and customers
2. **vehicles** - Vehicle information and status
3. **orders** - Delivery orders with pickup/delivery locations
4. **location_history** - GPS coordinates history for replay
5. **routes** - Optimized routes calculated by backend
6. **notifications** - User notifications

### Sample Data

After running `npm run setup-db`, you'll have:

- 1 Admin user (admin@fleet.com)
- 2 Driver users (driver1@fleet.com, driver2@fleet.com)
- 1 Customer (customer1@fleet.com)
- 2 Vehicles
- 1 Sample order

## 🔌 API Endpoints

### Orders

- `GET /api/orders` - Get all orders (with filters)
- `GET /api/orders/:id` - Get single order
- `POST /api/orders` - Create new order
- `PATCH /api/orders/:id/status` - Update order status
- `PATCH /api/orders/:id/assign` - Assign driver to order
- `DELETE /api/orders/:id` - Cancel order

### Drivers

- `GET /api/drivers` - Get all drivers
- `GET /api/drivers/:id` - Get driver details
- `GET /api/drivers/:id/location-history` - Get location history
- `GET /api/drivers/:id/stats` - Get driver performance stats
- `POST /api/drivers` - Create new driver
- `PATCH /api/drivers/:id/status` - Activate/deactivate driver

### Vehicles

- `GET /api/vehicles` - Get all vehicles
- `GET /api/vehicles/:id` - Get vehicle details
- `POST /api/vehicles` - Add new vehicle
- `PATCH /api/vehicles/:id` - Update vehicle
- `DELETE /api/vehicles/:id` - Delete vehicle

## 🧪 Testing Workflow

### 1. Create an Order

```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 4,
    "pickup_address": "Koramangala, Bangalore",
    "pickup_lat": 12.9352,
    "pickup_lng": 77.6245,
    "delivery_address": "Indiranagar, Bangalore",
    "delivery_lat": 12.9716,
    "delivery_lng": 77.6412,
    "weight_kg": 25.5,
    "price": 150
  }'
```

### 2. Assign Driver to Order

```bash
curl -X PATCH http://localhost:5000/api/orders/1/assign \
  -H "Content-Type: application/json" \
  -d '{
    "driver_id": 2,
    "vehicle_id": 1
  }'
```

### 3. Simulate Driver Movement (WebSocket)

Use the browser console or a Node.js script to send location updates every few seconds.

### 4. Track Order (Customer View)

```javascript
const socket = io('http://localhost:5000/customer');

socket.on('connect', () => {
  socket.emit('track:order', { orderId: 1 });
});

socket.on('order:initial:data', (order) => {
  console.log('Order details:', order);
});

socket.on('delivery:location:updated', (data) => {
  console.log('Driver location:', data.location);
});
```

## 🐛 Troubleshooting

### PostgreSQL Connection Issues

```bash
# Check if PostgreSQL is running
pg_isready

# Check connection
psql -U your_username -d fleet_tracker

# If you get "role does not exist"
createuser -s your_username
```

### Redis Connection Issues

```bash
# Check if Redis is running
redis-cli ping

# Should return PONG

# Start Redis if not running
redis-server
```

### Port Already in Use

```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>
```

### Module Not Found Errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## 🔜 Next Steps

Now that the backend is running, you can:

1. **Build the React Frontend**
   - Create real-time map with Leaflet/Mapbox
   - Driver dashboard to send location
   - Admin dashboard to monitor all drivers
   - Customer tracking page

2. **Add Authentication**
   - Implement JWT-based auth
   - Protect routes with middleware
   - Add login/signup pages

3. **Implement Route Optimization**
   - Add Dijkstra's algorithm for shortest path
   - Calculate ETA based on traffic
   - Multi-stop route optimization

4. **Add Advanced Features**
   - Push notifications
   - SMS alerts
   - Historical playback
   - Analytics dashboard

## 📚 Resources

- [Express.js Documentation](https://expressjs.com/)
- [Socket.io Documentation](https://socket.io/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Redis Documentation](https://redis.io/documentation)

## 🤝 Need Help?

If you encounter issues:
1. Check the console for error messages
2. Verify PostgreSQL and Redis are running
3. Check `.env` configuration
4. Review the API response for error details

---

**Status:** ✅ Backend Complete and Ready!

Next: Build the React frontend to visualize everything! 🎨
