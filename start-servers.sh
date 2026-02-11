#!/bin/bash

# 🚀 START BOTH SERVERS - Fleet Tracker
# This script starts both backend and frontend servers

echo "🚀 Starting Fleet Tracker Servers..."
echo ""

# Check if PostgreSQL is running
echo "📊 Checking PostgreSQL..."
if ! pg_isready > /dev/null 2>&1; then
  echo "❌ PostgreSQL is not running!"
  echo "   Start it with: brew services start postgresql"
  exit 1
fi
echo "✅ PostgreSQL is running"
echo ""

# Check if Redis is running
echo "📦 Checking Redis..."
if ! redis-cli ping > /dev/null 2>&1; then
  echo "❌ Redis is not running!"
  echo "   Start it with: brew services start redis"
  exit 1
fi
echo "✅ Redis is running"
echo ""

# Start Backend Server
echo "🔧 Starting Backend Server (Port 5001)..."
cd server
npm start > ../logs/backend.log 2>&1 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
cd ..

# Wait for backend to start
sleep 3

# Check if backend started
if lsof -i :5001 > /dev/null 2>&1; then
  echo "✅ Backend server is running!"
else
  echo "❌ Backend server failed to start"
  echo "   Check logs/backend.log for errors"
  exit 1
fi
echo ""

# Start Frontend Server
echo "⚛️  Starting Frontend Server (Port 3000)..."
cd client
npm start > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"
cd ..

echo ""
echo "✅ Both servers are starting!"
echo ""
echo "📝 Server Info:"
echo "   Backend:  http://localhost:5001"
echo "   Frontend: http://localhost:3000"
echo ""
echo "📋 Process IDs:"
echo "   Backend PID:  $BACKEND_PID"
echo "   Frontend PID: $FRONTEND_PID"
echo ""
echo "📊 To view logs:"
echo "   Backend:  tail -f logs/backend.log"
echo "   Frontend: tail -f logs/frontend.log"
echo ""
echo "🛑 To stop servers:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo "   Or run: ./stop-servers.sh"
echo ""
echo "🎉 Fleet Tracker is ready!"
echo "   Open http://localhost:3000 in your browser"
