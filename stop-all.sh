#!/bin/bash
# 🛑 Fleet Tracker - Stop All Services

echo "🛑 Stopping Fleet Tracker System..."
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

# Stop backend (port 5001)
if lsof -ti :5001 > /dev/null 2>&1; then
  echo -e "${RED}Stopping Backend (Port 5001)...${NC}"
  lsof -ti :5001 | xargs kill -9 2>/dev/null
  echo -e "${GREEN}✓ Backend stopped${NC}"
else
  echo "Backend not running"
fi

# Stop frontend (port 3000)
if lsof -ti :3000 > /dev/null 2>&1; then
  echo -e "${RED}Stopping Frontend (Port 3000)...${NC}"
  lsof -ti :3000 | xargs kill -9 2>/dev/null
  echo -e "${GREEN}✓ Frontend stopped${NC}"
else
  echo "Frontend not running"
fi

# Stop driver simulator
if pm2 list | grep -q "fleet-simulator" 2>/dev/null; then
  echo -e "${RED}Stopping Driver Simulator (PM2)...${NC}"
  pm2 stop fleet-simulator
  pm2 delete fleet-simulator
  echo -e "${GREEN}✓ Simulator stopped${NC}"
elif ps aux | grep -E "[n]ode.*simulate-all-drivers" > /dev/null 2>&1; then
  echo -e "${RED}Stopping Driver Simulator...${NC}"
  pkill -f "simulate-all-drivers" 2>/dev/null
  echo -e "${GREEN}✓ Simulator stopped${NC}"
else
  echo "Simulator not running"
fi

echo ""
echo -e "${GREEN}✅ All services stopped!${NC}"
