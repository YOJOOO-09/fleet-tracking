#!/bin/bash

# 🚀 START SERVERS - Keeps them running persistently

cd "$(dirname "$0")"

echo "🛑 Stopping any existing servers..."
lsof -ti:5001 | xargs kill -9 2>/dev/null
lsof -ti:3000 | xargs kill -9 2>/dev/null
sleep 2

echo "🚀 Starting Backend Server..."
cd server
nohup npm start > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
cd ..

sleep 3

echo "🚀 Starting Frontend Server..."
cd client
nohup npm start > ../frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"
cd ..

sleep 5

echo ""
echo "✅ Servers started!"
echo "   Backend:  http://localhost:5001 (PID: $BACKEND_PID)"
echo "   Frontend: http://localhost:3000 (PID: $FRONTEND_PID)"
echo ""
echo "📋 Check status: lsof -i:5001 && lsof -i:3000"
echo "🛑 Stop servers: kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "📊 View logs:"
echo "   Backend:  tail -f backend.log"
echo "   Frontend: tail -f frontend.log"
