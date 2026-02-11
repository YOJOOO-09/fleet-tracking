#!/bin/bash

# 🛑 STOP ALL SERVERS - Fleet Tracker

echo "🛑 Stopping Fleet Tracker Servers..."
echo ""

# Kill backend (port 5001)
echo "Stopping backend server..."
lsof -ti :5001 | xargs kill -9 2>/dev/null
if [ $? -eq 0 ]; then
  echo "✅ Backend stopped"
else
  echo "⚠️  No backend server running on port 5001"
fi

# Kill frontend (port 3000)
echo "Stopping frontend server..."
lsof -ti :3000 | xargs kill -9 2>/dev/null
if [ $? -eq 0 ]; then
  echo "✅ Frontend stopped"
else
  echo "⚠️  No frontend server running on port 3000"
fi

echo ""
echo "✅ All servers stopped!"
