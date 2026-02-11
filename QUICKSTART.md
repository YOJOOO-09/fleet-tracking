# ⚡ Quick Start Guide

## Start Your Server (Every Time)

```bash
# Terminal 1: Start the server
cd /Users/priyanshubirla/Desktop/fleet-tracker/server
node src/index.js

# You should see:
# ✅ Redis connected
# 🚀 Server running on port 5001
# 📡 WebSocket server ready
```

## Test the Backend

### Option 1: Browser (Easiest)
1. Open: `/Users/priyanshubirla/Desktop/fleet-tracker/test.html`
2. Click buttons to test APIs and WebSockets

### Option 2: Terminal
```bash
# Test health
curl http://localhost:5001/health

# Get orders
curl http://localhost:5001/api/orders

# Get drivers
curl http://localhost:5001/api/drivers
```

## Common Commands

```bash
# Setup database (first time only)
npm run setup-db

# Start server
node src/index.js

# Stop server
Ctrl + C

# If port is busy
lsof -ti :5001 | xargs kill -9
```

## What's Working

✅ REST APIs for orders, drivers, vehicles
✅ Real-time WebSocket connections
✅ PostgreSQL database with sample data
✅ Redis caching
✅ Browser test page

## Next: Build the Frontend

```bash
cd /Users/priyanshubirla/Desktop/fleet-tracker/client
npx create-react-app .
npm install axios socket.io-client react-router-dom leaflet react-leaflet
```

Then ask me: "Build the React map component"
