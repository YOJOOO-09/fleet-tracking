#!/bin/bash

# Quick Test - All Features

echo "🧪 Testing Fleet Tracker Features..."
echo ""

BASE_URL="http://localhost:5001"

# Test 1: Health Check
echo "1️⃣  Testing Health Check..."
HEALTH=$(curl -s $BASE_URL/health)
if echo $HEALTH | grep -q "OK"; then
    echo "✅ Health check passed"
    echo "   $HEALTH"
else
    echo "❌ Health check failed"
    echo "   Response: $HEALTH"
fi
echo ""

# Test 2: Predictions API (No auth needed)
echo "2️⃣  Testing AI Predictions..."
PRED=$(curl -s $BASE_URL/api/predictions)
if echo $PRED | grep -q "predictions"; then
    echo "✅ Predictions API working"
    echo "   Sample: $(echo $PRED | cut -c 1-100)..."
else
    echo "❌ Predictions API failed"
    echo "   Response: $PRED"
fi
echo ""

# Test 3: Gamification Leaderboard (No auth needed)
echo "3️⃣  Testing Gamification Leaderboard..."
LEADER=$(curl -s $BASE_URL/api/gamification/leaderboard)
if echo $LEADER | grep -q "leaderboard" || echo $LEADER | grep -q "\["; then
    echo "✅ Leaderboard API working"
    echo "   Sample: $(echo $LEADER | cut -c 1-100)..."
else
    echo "❌ Leaderboard API failed"
    echo "   Response: $LEADER"
fi
echo ""

# Test 4: Auth Login
echo "4️⃣  Testing Authentication..."
LOGIN=$(curl -s -X POST $BASE_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}')
  
if echo $LOGIN | grep -q "token"; then
    echo "✅ Authentication working"
    TOKEN=$(echo $LOGIN | grep -o '"token":"[^"]*' | grep -o '[^"]*$')
    echo "   Got token: ${TOKEN:0:30}..."
else
    echo "❌ Authentication failed"
    echo "   Response: $LOGIN"
fi
echo ""

# Test 5: Frontend
echo "5️⃣  Testing Frontend..."
FRONTEND=$(curl -s http://localhost:3000 2>&1 | head -5)
if echo $FRONTEND | grep -q "html" || echo $FRONTEND | grep -q "<!DOCTYPE"; then
    echo "✅ Frontend is running"
else
    echo "⏳ Frontend starting... (check http://localhost:3000)"
fi
echo ""

# Test 6: Database Data
echo "6️⃣  Testing Database..."
DB_CHECK=$(psql -U postgres -d fleet_tracker -t -c "SELECT COUNT(*) FROM order_history_hourly;" 2>/dev/null | tr -d ' ')
if [ "$DB_CHECK" -gt 0 ]; then
    echo "✅ Database has $DB_CHECK records in order_history_hourly"
else
    echo "⚠️  Database needs demo data"
    echo "   Run: node server/create-demo-data.js"
fi
echo ""

echo "═══════════════════════════════════════════"
echo "🎯 Quick Access URLs:"
echo "   Frontend:    http://localhost:3000"
echo "   Backend API: http://localhost:5001"
echo "   Health:      http://localhost:5001/health"
echo ""
echo "   Login:       http://localhost:3000/login"
echo "   Predictions: http://localhost:3000/predictions"
echo "   Leaderboard: http://localhost:3000/leaderboard"
echo "   Analytics:   http://localhost:3000/analytics"
echo ""
echo "👤 Demo Login:"
echo "   admin@example.com / admin123"
echo "═══════════════════════════════════════════"
