#!/bin/bash
# 📊 Fleet Tracker - System Status

echo "📊 Fleet Tracker System Status"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check Backend
echo -n "🖥️  Backend (Port 5001):    "
if lsof -i :5001 > /dev/null 2>&1; then
  PID=$(lsof -ti :5001)
  echo -e "${GREEN}✓ Running${NC} (PID: $PID)"
else
  echo -e "${RED}✗ Not Running${NC}"
fi

# Check Frontend
echo -n "⚛️  Frontend (Port 3000):   "
if lsof -i :3000 > /dev/null 2>&1; then
  PID=$(lsof -ti :3000 | head -1)
  echo -e "${GREEN}✓ Running${NC} (PID: $PID)"
else
  echo -e "${RED}✗ Not Running${NC}"
fi

# Check Simulator
echo -n "🚗 Driver Simulator:       "
if pm2 list | grep -q "fleet-simulator.*online" 2>/dev/null; then
  echo -e "${GREEN}✓ Running${NC} (PM2)"
elif ps aux | grep -E "[n]ode.*simulate-all-drivers" > /dev/null 2>&1; then
  PID=$(ps aux | grep -E "[n]ode.*simulate-all-drivers" | grep -v grep | awk '{print $2}')
  echo -e "${GREEN}✓ Running${NC} (PID: $PID)"
else
  echo -e "${RED}✗ Not Running${NC}"
fi

# Check Redis
echo -n "💾 Redis:                  "
if redis-cli ping > /dev/null 2>&1; then
  echo -e "${GREEN}✓ Running${NC}"
else
  echo -e "${RED}✗ Not Running${NC}"
fi

# Check PostgreSQL
echo -n "🗄️  PostgreSQL:             "
if psql -U priyanshubirla -d fleet_tracker -c "SELECT 1" > /dev/null 2>&1; then
  echo -e "${GREEN}✓ Running${NC}"
else
  echo -e "${RED}✗ Not Running${NC}"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Show recent simulator activity
if ps aux | grep -E "[n]ode.*simulate-all-drivers" > /dev/null 2>&1; then
  echo ""
  echo "📡 Recent Simulator Activity:"
  if [ -f server/simulator.log ]; then
    tail -5 server/simulator.log
  fi
fi

echo ""
echo "🔗 URLs:"
echo "   Backend:   http://localhost:5001/health"
echo "   Frontend:  http://localhost:3000"
echo "   API Docs:  http://localhost:5001/api/drivers"
