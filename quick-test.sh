#!/bin/bash

# 🚀 Quick Test - Start Everything and Open Test Dashboard

echo "╔════════════════════════════════════════════════════════════╗"
echo "║                                                            ║"
echo "║   🚀 FLEET TRACKER - ALL FEATURES TEST LAUNCHER 🚀        ║"
echo "║                                                            ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Check if already running
if lsof -ti:5001 > /dev/null 2>&1; then
    echo "✅ Backend already running on port 5001"
else
    echo "🔧 Starting backend server..."
    cd server
    npm start > ../logs/backend.log 2>&1 &
    BACKEND_PID=$!
    echo "✅ Backend starting... (PID: $BACKEND_PID)"
    cd ..
fi

if lsof -ti:3000 > /dev/null 2>&1; then
    echo "✅ Frontend already running on port 3000"
else
    echo "🔧 Starting frontend server..."
    cd client
    npm start > ../logs/frontend.log 2>&1 &
    FRONTEND_PID=$!
    echo "✅ Frontend starting... (PID: $FRONTEND_PID)"
    cd ..
fi

echo ""
echo "⏳ Waiting for servers to start (15 seconds)..."
sleep 15

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                    🎉 READY TO TEST! 🎉                   ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "📊 Backend:  http://localhost:5001"
echo "🌐 Frontend: http://localhost:3000"
echo "🧪 Test Dashboard: http://localhost:3000/test-features"
echo ""
echo "📝 Next Steps:"
echo "   1. Login at: http://localhost:3000/login"
echo "   2. Go to: http://localhost:3000/test-features"
echo "   3. Test all 5 features in the tabs"
echo ""
echo "📖 Full Testing Guide: See TESTING_GUIDE.md"
echo ""
echo "🛑 To stop servers: ./stop-all.sh"
echo ""

# Open browser (macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "🌐 Opening test dashboard in browser..."
    sleep 2
    open "http://localhost:3000/test-features"
fi

echo ""
echo "✨ Happy Testing! ✨"
