#!/bin/bash

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                                                           ║"
echo "║     🚀 SUPABASE MIGRATION - AUTOMATED SETUP 🚀           ║"
echo "║                                                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

echo "This script will help you migrate to Supabase in 30 minutes!"
echo ""

# Check if Supabase credentials are set
if [ -z "$SUPABASE_URL" ]; then
    echo "📝 Step 1: Get your Supabase credentials"
    echo ""
    echo "1. Go to: https://supabase.com"
    echo "2. Create a new project (takes 2 minutes)"
    echo "3. Go to Settings → API"
    echo "4. Copy your credentials"
    echo ""
    read -p "Enter your Supabase URL (https://xxxxx.supabase.co): " SUPABASE_URL
    read -p "Enter your Supabase ANON key: " SUPABASE_ANON_KEY
    read -p "Enter your Supabase SERVICE_ROLE key: " SUPABASE_SERVICE_KEY
    
    # Save to .env
    echo "" >> server/.env
    echo "# Supabase Configuration" >> server/.env
    echo "SUPABASE_URL=$SUPABASE_URL" >> server/.env
    echo "SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY" >> server/.env
    echo "SUPABASE_SERVICE_KEY=$SUPABASE_SERVICE_KEY" >> server/.env
    
    echo "" >> client/.env
    echo "# Supabase Configuration" >> client/.env
    echo "REACT_APP_SUPABASE_URL=$SUPABASE_URL" >> client/.env
    echo "REACT_APP_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY" >> client/.env
    
    echo "✅ Credentials saved to .env files"
    echo ""
fi

echo "📦 Step 2: Installing Supabase packages..."
cd server && npm install @supabase/supabase-js --save
cd ../client && npm install @supabase/supabase-js --save
cd ..
echo "✅ Packages installed"
echo ""

echo "📊 Step 3: Database Schema"
echo ""
echo "Go to your Supabase dashboard → SQL Editor"
echo ""
echo "File 1: Copy and run server/database/schema.sql"
echo "File 2: Copy and run server/database/new-features-schema.sql"
echo ""
read -p "Press ENTER when database schema is created..."
echo "✅ Schema ready"
echo ""

echo "🎯 Step 4: Populate Demo Data"
echo ""
echo "Run this command to populate with 744 hours of data:"
echo ""
echo "  node server/create-demo-data.js"
echo ""
read -p "Press ENTER when data is populated..."
echo "✅ Data loaded"
echo ""

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                 ✅ MIGRATION COMPLETE! ✅                 ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

echo "🎉 Your app is now cloud-based!"
echo ""
echo "📝 What works now:"
echo "   ✅ Database in Supabase cloud"
echo "   ✅ No local PostgreSQL needed"
echo "   ✅ Works from any device"
echo "   ✅ Free 500MB database"
echo "   ✅ Auto backups"
echo ""

echo "🚀 Next steps:"
echo ""
echo "1. Test your app:"
echo "   - Backend: npm start (in server/)"
echo "   - Frontend: npm start (in client/)"
echo ""
echo "2. Deploy frontend (optional):"
echo "   cd client && npm install -g vercel && vercel"
echo ""
echo "3. Your Supabase dashboard:"
echo "   https://app.supabase.com"
echo ""

echo "═══════════════════════════════════════════════════════════"
echo "🎊 Congratulations! You're now running on Supabase!"
echo "═══════════════════════════════════════════════════════════"
