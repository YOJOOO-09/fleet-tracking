#!/bin/bash
# 🚀 Fleet Tracker - Start All Services
# This script starts backend, frontend, and driver simulators

echo "🚀 Starting Fleet Tracker System..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if servers are already running
if lsof -i :5001 > /dev/null 2>&1; then
  echo -e "${YELLOW}⚠️  Backend already running on port 5001${NC}"
else
  echo -e "${BLUE}📦 Starting Backend Server (Port 5001)...${NC}"
  cd server
  nohup npm start > ../logs/backend.log 2>&1 &
  BACKEND_PID=$!
  echo "   PID: $BACKEND_PID"
  cd ..
  sleep 2
fi

if lsof -i :3000 > /dev/null 2>&1; then
  echo -e "${YELLOW}⚠️  Frontend already running on port 3000${NC}"
else
  echo -e "${BLUE}⚛️  Starting Frontend (Port 3000)...${NC}"
  cd client
  nohup npm start > ../logs/frontend.log 2>&1 &
  FRONTEND_PID=$!
  echo "   PID: $FRONTEND_PID"
  cd ..
  sleep 3
fi

# Check if simulator is already running
if pm2 list | grep -q "fleet-simulator.*online" 2>/dev/null; then
  echo -e "${YELLOW}⚠️  Driver simulator already running (PM2)${NC}"
elif ps aux | grep -E "[n]ode.*simulate-all-drivers" > /dev/null 2>&1; then
  echo -e "${YELLOW}⚠️  Driver simulator already running${NC}"
else
  echo -e "${BLUE}🚗 Starting Driver Simulator with PM2...${NC}"
  cd server
  pm2 start simulate-all-drivers.js --name "fleet-simulator" --interpreter node
  pm2 save
  cd ..
fi

echo ""
echo -e "${GREEN}✅ All services started!${NC}"
echo ""
echo "📋 Services:"
echo "   🖥️  Backend:    http://localhost:5001"
echo "   ⚛️  Frontend:   http://localhost:3000"
echo "   🚗 Simulator:  Running in background"
echo ""
echo "📁 Logs:"
echo "   Backend:    logs/backend.log"
echo "   Frontend:   logs/frontend.log"
echo "   Simulator:  server/simulator.log"
echo ""
echo "🛑 To stop all services, run: ./stop-all.sh"
