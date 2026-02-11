#!/bin/bash

# Fleet Tracker - Complete Startup Script
# This script starts everything needed to run the project

echo "╔══════════════════════════════════════════════════════════╗"
echo "║                                                          ║"
echo "║         🚀 FLEET TRACKER - COMPLETE STARTUP 🚀          ║"
echo "║                                                          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to check if a port is in use
check_port() {
    lsof -ti:$1 > /dev/null 2>&1
    return $?
}

# Function to kill process on port
kill_port() {
    echo -e "${YELLOW}⏹️  Stopping existing process on port $1...${NC}"
    lsof -ti:$1 | xargs kill -9 2>/dev/null
    sleep 2
}

# 1. Check PostgreSQL
echo -e "${BLUE}📊 Step 1: Checking PostgreSQL...${NC}"
if pg_isready > /dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL is running${NC}"
else
    echo -e "${RED}❌ PostgreSQL is not running${NC}"
    echo -e "${YELLOW}Starting PostgreSQL...${NC}"
    brew services start postgresql@14 || brew services start postgresql
    sleep 3
    if pg_isready > /dev/null 2>&1; then
        echo -e "${GREEN}✅ PostgreSQL started successfully${NC}"
    else
        echo -e "${RED}❌ Failed to start PostgreSQL${NC}"
        echo "Please start PostgreSQL manually: brew services start postgresql@14"
        exit 1
    fi
fi
echo ""

# 2. Check Redis
echo -e "${BLUE}📦 Step 2: Checking Redis...${NC}"
if redis-cli ping > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Redis is running${NC}"
else
    echo -e "${YELLOW}Starting Redis...${NC}"
    brew services start redis
    sleep 2
    if redis-cli ping > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Redis started successfully${NC}"
    else
        echo -e "${YELLOW}⚠️  Redis not available (optional)${NC}"
    fi
fi
echo ""

# 3. Check Database Setup
echo -e "${BLUE}🗄️  Step 3: Checking Database...${NC}"
DB_EXISTS=$(psql -U postgres -lqt | cut -d \| -f 1 | grep -w fleet_tracker | wc -l)
if [ $DB_EXISTS -eq 0 ]; then
    echo -e "${YELLOW}Creating database 'fleet_tracker'...${NC}"
    createdb -U postgres fleet_tracker 2>/dev/null
    echo -e "${GREEN}✅ Database created${NC}"
    
    echo -e "${YELLOW}Running schema setup...${NC}"
    psql -U postgres -d fleet_tracker -f server/database/schema.sql > /dev/null 2>&1
    psql -U postgres -d fleet_tracker -f server/database/new-features-schema.sql > /dev/null 2>&1
    echo -e "${GREEN}✅ Schema created${NC}"
    
    echo -e "${YELLOW}Populating demo data...${NC}"
    cd server && node create-demo-data.js && cd ..
    echo -e "${GREEN}✅ Demo data loaded${NC}"
else
    echo -e "${GREEN}✅ Database 'fleet_tracker' exists${NC}"
fi
echo ""

# 4. Install Dependencies
echo -e "${BLUE}📦 Step 4: Checking Dependencies...${NC}"

# Backend dependencies
if [ ! -d "server/node_modules" ]; then
    echo -e "${YELLOW}Installing backend dependencies...${NC}"
    cd server && npm install && cd ..
    echo -e "${GREEN}✅ Backend dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Backend dependencies already installed${NC}"
fi

# Frontend dependencies
if [ ! -d "client/node_modules" ]; then
    echo -e "${YELLOW}Installing frontend dependencies...${NC}"
    cd client && npm install && cd ..
    echo -e "${GREEN}✅ Frontend dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Frontend dependencies already installed${NC}"
fi
echo ""

# 5. Clean up old processes
echo -e "${BLUE}🧹 Step 5: Cleaning up old processes...${NC}"
if check_port 5001; then
    kill_port 5001
fi
if check_port 3000; then
    kill_port 3000
fi
echo -e "${GREEN}✅ Ports cleaned${NC}"
echo ""

# 6. Start Backend
echo -e "${BLUE}🔧 Step 6: Starting Backend Server...${NC}"
cd server
npm start > ../logs/backend.log 2>&1 &
BACKEND_PID=$!
cd ..
echo -e "${GREEN}✅ Backend starting (PID: $BACKEND_PID)${NC}"
echo ""

# Wait for backend to be ready
echo -e "${YELLOW}⏳ Waiting for backend to be ready...${NC}"
for i in {1..30}; do
    if curl -s http://localhost:5001/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is ready!${NC}"
        break
    fi
    sleep 1
    echo -n "."
done
echo ""

# 7. Start Frontend
echo -e "${BLUE}⚛️  Step 7: Starting Frontend...${NC}"
cd client
BROWSER=none npm start > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..
echo -e "${GREEN}✅ Frontend starting (PID: $FRONTEND_PID)${NC}"
echo ""

# Wait for frontend to be ready
echo -e "${YELLOW}⏳ Waiting for frontend to be ready...${NC}"
for i in {1..60}; do
    if curl -s http://localhost:3000 > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Frontend is ready!${NC}"
        break
    fi
    sleep 1
    echo -n "."
done
echo ""

# 8. Summary
echo "╔══════════════════════════════════════════════════════════╗"
echo "║                                                          ║"
echo "║            ✅ FLEET TRACKER IS NOW RUNNING! ✅           ║"
echo "║                                                          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}🌐 Frontend:${NC}  http://localhost:3000"
echo -e "${GREEN}🔧 Backend:${NC}   http://localhost:5001"
echo -e "${GREEN}📊 Health:${NC}    http://localhost:5001/health"
echo ""
echo -e "${BLUE}📝 Demo Credentials:${NC}"
echo "   Admin:    admin@example.com / admin123"
echo "   Driver:   driver@example.com / driver123"
echo "   Customer: customer@example.com / customer123"
echo ""
echo -e "${BLUE}🎯 Quick Access URLs:${NC}"
echo "   Login:       http://localhost:3000/login"
echo "   Dashboard:   http://localhost:3000/admin"
echo "   Analytics:   http://localhost:3000/analytics"
echo "   Predictions: http://localhost:3000/predictions"
echo ""
echo -e "${BLUE}📋 Logs:${NC}"
echo "   Backend:  tail -f logs/backend.log"
echo "   Frontend: tail -f logs/frontend.log"
echo ""
echo -e "${BLUE}🛑 To stop:${NC}"
echo "   ./stop-all.sh"
echo ""
echo -e "${YELLOW}⏳ Opening browser in 3 seconds...${NC}"
sleep 3

# Open browser
if command -v open > /dev/null; then
    open http://localhost:3000
elif command -v xdg-open > /dev/null; then
    xdg-open http://localhost:3000
fi

echo -e "${GREEN}🎉 Happy tracking!${NC}"
