#!/bin/bash

# 🎯 Fleet Tracker - Quick Commands Reference

echo "======================================"
echo "🚚 FLEET TRACKER - QUICK COMMANDS"
echo "======================================"
echo ""

echo "📊 SERVICE STATUS:"
echo "-----------------------------------"
echo -n "Backend (Port 5001): "
if lsof -i :5001 | grep LISTEN > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "❌ Not Running"
fi

echo -n "Frontend (Port 3000): "
if lsof -i :3000 | grep LISTEN > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "❌ Not Running"
fi

echo -n "PostgreSQL: "
if pg_isready > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "❌ Not Running"
fi

echo -n "Redis: "
if redis-cli ping > /dev/null 2>&1; then
    echo "✅ Running"
else
    echo "❌ Not Running"
fi

echo ""
echo "🌐 ACCESS URLS:"
echo "-----------------------------------"
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:5001"
echo "Health:   http://localhost:5001/health"
echo ""

echo "🔐 TEST CREDENTIALS:"
echo "-----------------------------------"
echo "Admin:    admin@fleet.com / admin123"
echo "Driver:   driver@fleet.com / driver123"
echo "Customer: customer@test.com / customer123"
echo ""

echo "📝 USEFUL COMMANDS:"
echo "-----------------------------------"
echo "View backend logs:  tail -f logs/backend.log"
echo "View frontend logs: tail -f logs/frontend.log"
echo "Stop backend:       lsof -ti :5001 | xargs kill -9"
echo "Stop frontend:      lsof -ti :3000 | xargs kill -9"
echo "Restart all:        ./start-servers.sh"
echo ""

echo "✨ FEATURES TO TEST:"
echo "-----------------------------------"
echo "1. Login as admin (admin@fleet.com)"
echo "2. View dashboard and analytics"
echo "3. Create new orders"
echo "4. Assign drivers to orders"
echo "5. View live map with driver locations"
echo "6. Check real-time order tracking"
echo ""

echo "======================================"
