#!/bin/bash

# Fleet Tracker - New Features Database Setup Script

echo "╔════════════════════════════════════════════════════════════════════════════╗"
echo "║                                                                            ║"
echo "║           🚀 FLEET TRACKER - DATABASE SETUP SCRIPT 🚀                     ║"
echo "║                                                                            ║"
echo "╚════════════════════════════════════════════════════════════════════════════╝"
echo ""

# Get database credentials
read -p "Enter PostgreSQL username (default: postgres): " PGUSER
PGUSER=${PGUSER:-postgres}

read -p "Enter database name (default: fleet_tracker): " PGDB
PGDB=${PGDB:-fleet_tracker}

echo ""
echo "📊 Running database schema..."
echo ""

# Run the schema
PGPASSWORD="" psql -U "$PGUSER" -d "$PGDB" -f database/new-features-schema.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Database setup completed successfully!"
    echo ""
    echo "📋 Created tables:"
    echo "  ✓ achievements"
    echo "  ✓ leaderboard"
    echo "  ✓ achievement_definitions"
    echo "  ✓ proof_of_delivery"
    echo "  ✓ order_history_hourly"
    echo "  ✓ demand_predictions"
    echo "  ✓ tracking_links"
    echo "  ✓ push_subscriptions"
    echo "  ✓ driver_reviews"
    echo ""
else
    echo ""
    echo "❌ Database setup failed!"
    echo ""
    echo "Manual setup:"
    echo "  1. Open PostgreSQL: psql -U $PGUSER -d $PGDB"
    echo "  2. Run: \\i database/new-features-schema.sql"
    echo ""
fi
