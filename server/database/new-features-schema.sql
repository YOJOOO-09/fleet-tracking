-- ============================================================================
-- ADVANCED FEATURES DATABASE SCHEMA
-- Features: Gamification, Proof of Delivery, AI Predictions, Share Links
-- ============================================================================

-- 1. GAMIFICATION SYSTEM
-- ============================================================================

-- Driver achievements and badges
CREATE TABLE IF NOT EXISTS achievements (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    achievement_type VARCHAR(50) NOT NULL,
    achievement_name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    points INTEGER DEFAULT 0,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(driver_id, achievement_type)
);

-- Driver leaderboard points
CREATE TABLE IF NOT EXISTS leaderboard (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    total_points INTEGER DEFAULT 0,
    weekly_points INTEGER DEFAULT 0,
    monthly_points INTEGER DEFAULT 0,
    total_deliveries INTEGER DEFAULT 0,
    perfect_deliveries INTEGER DEFAULT 0,
    streak_days INTEGER DEFAULT 0,
    last_delivery_date DATE,
    rating DECIMAL(3,2) DEFAULT 5.00,
    rank INTEGER,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(driver_id)
);

-- Achievement definitions
CREATE TABLE IF NOT EXISTS achievement_definitions (
    id SERIAL PRIMARY KEY,
    type VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    points INTEGER DEFAULT 0,
    condition_type VARCHAR(50),
    condition_value INTEGER
);

-- Insert default achievements
INSERT INTO achievement_definitions (type, name, description, icon, points, condition_type, condition_value) VALUES
('first_delivery', 'First Delivery', 'Complete your first delivery', '🎯', 10, 'deliveries', 1),
('deliveries_10', 'Getting Started', 'Complete 10 deliveries', '🚀', 50, 'deliveries', 10),
('deliveries_50', 'Experienced Driver', 'Complete 50 deliveries', '⭐', 200, 'deliveries', 50),
('deliveries_100', 'Century Club', 'Complete 100 deliveries', '💯', 500, 'deliveries', 100),
('deliveries_500', 'Elite Driver', 'Complete 500 deliveries', '👑', 2000, 'deliveries', 500),
('perfect_week', 'Perfect Week', 'Complete a week with 5.0 rating', '✨', 300, 'rating', 5),
('speed_demon', 'Speed Demon', 'Complete 20 deliveries in one day', '⚡', 400, 'daily_deliveries', 20),
('streak_7', 'Week Warrior', 'Work for 7 consecutive days', '🔥', 250, 'streak', 7),
('streak_30', 'Month Master', 'Work for 30 consecutive days', '🏆', 1000, 'streak', 30)
ON CONFLICT (type) DO NOTHING;

-- 2. PROOF OF DELIVERY
-- ============================================================================

CREATE TABLE IF NOT EXISTS proof_of_delivery (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    driver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT,
    signature_data TEXT,
    notes TEXT,
    delivered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    recipient_name VARCHAR(100),
    UNIQUE(order_id)
);

-- 3. AI DEMAND PREDICTION
-- ============================================================================

-- Historical order data for predictions
CREATE TABLE IF NOT EXISTS order_history_hourly (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    hour INTEGER NOT NULL CHECK (hour >= 0 AND hour < 24),
    order_count INTEGER DEFAULT 0,
    avg_order_value DECIMAL(10, 2),
    active_drivers INTEGER DEFAULT 0,
    avg_delivery_time INTEGER,
    day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week < 7),
    is_weekend BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(date, hour)
);

-- Demand predictions
CREATE TABLE IF NOT EXISTS demand_predictions (
    id SERIAL PRIMARY KEY,
    prediction_date DATE NOT NULL,
    prediction_hour INTEGER NOT NULL CHECK (prediction_hour >= 0 AND prediction_hour < 24),
    predicted_orders INTEGER,
    confidence_score DECIMAL(5, 2),
    recommended_drivers INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(prediction_date, prediction_hour)
);

-- 4. SHAREABLE TRACKING LINKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking_links (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    share_token VARCHAR(100) UNIQUE NOT NULL,
    expires_at TIMESTAMP,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_viewed_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    UNIQUE(order_id)
);

-- 5. PUSH NOTIFICATION SUBSCRIPTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS push_subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, endpoint)
);

-- 6. DRIVER RATINGS & REVIEWS
-- ============================================================================

CREATE TABLE IF NOT EXISTS driver_reviews (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    driver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    customer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(order_id)
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_achievements_driver ON achievements(driver_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_driver ON leaderboard(driver_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_rank ON leaderboard(rank);
CREATE INDEX IF NOT EXISTS idx_pod_order ON proof_of_delivery(order_id);
CREATE INDEX IF NOT EXISTS idx_pod_driver ON proof_of_delivery(driver_id);
CREATE INDEX IF NOT EXISTS idx_order_history_date ON order_history_hourly(date, hour);
CREATE INDEX IF NOT EXISTS idx_predictions_date ON demand_predictions(prediction_date, prediction_hour);
CREATE INDEX IF NOT EXISTS idx_tracking_token ON tracking_links(share_token);
CREATE INDEX IF NOT EXISTS idx_tracking_order ON tracking_links(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_driver ON driver_reviews(driver_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order ON driver_reviews(order_id);

-- ============================================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================================

-- Update leaderboard automatically when order is completed
CREATE OR REPLACE FUNCTION update_leaderboard_on_delivery()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'delivered' AND (OLD.status IS NULL OR OLD.status != 'delivered') THEN
        INSERT INTO leaderboard (driver_id, total_deliveries, total_points)
        VALUES (NEW.driver_id, 1, 10)
        ON CONFLICT (driver_id) 
        DO UPDATE SET 
            total_deliveries = leaderboard.total_deliveries + 1,
            total_points = leaderboard.total_points + 10,
            weekly_points = leaderboard.weekly_points + 10,
            monthly_points = leaderboard.monthly_points + 10,
            last_delivery_date = CURRENT_DATE,
            updated_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_leaderboard
AFTER UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION update_leaderboard_on_delivery();

-- Update order history hourly for predictions
CREATE OR REPLACE FUNCTION update_order_history()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'delivered' THEN
        INSERT INTO order_history_hourly (
            date, 
            hour, 
            order_count, 
            day_of_week, 
            is_weekend
        )
        VALUES (
            CURRENT_DATE,
            EXTRACT(HOUR FROM CURRENT_TIMESTAMP),
            1,
            EXTRACT(DOW FROM CURRENT_DATE),
            EXTRACT(DOW FROM CURRENT_DATE) IN (0, 6)
        )
        ON CONFLICT (date, hour)
        DO UPDATE SET 
            order_count = order_history_hourly.order_count + 1;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_history
AFTER UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION update_order_history();

-- ============================================================================
-- VIEWS FOR ANALYTICS
-- ============================================================================

-- Leaderboard view with rankings
CREATE OR REPLACE VIEW leaderboard_rankings AS
SELECT 
    l.driver_id,
    u.name,
    u.email,
    l.total_points,
    l.weekly_points,
    l.monthly_points,
    l.total_deliveries,
    l.perfect_deliveries,
    l.streak_days,
    l.rating,
    ROW_NUMBER() OVER (ORDER BY l.total_points DESC) as rank,
    ROW_NUMBER() OVER (ORDER BY l.weekly_points DESC) as weekly_rank,
    ROW_NUMBER() OVER (ORDER BY l.monthly_points DESC) as monthly_rank
FROM leaderboard l
JOIN users u ON l.driver_id = u.id
WHERE u.role = 'driver';

-- Driver achievements view
CREATE OR REPLACE VIEW driver_achievements_view AS
SELECT 
    a.driver_id,
    u.name as driver_name,
    a.achievement_type,
    a.achievement_name,
    a.description,
    a.icon,
    a.points,
    a.earned_at
FROM achievements a
JOIN users u ON a.driver_id = u.id
ORDER BY a.earned_at DESC;

-- Order demand by hour
CREATE OR REPLACE VIEW hourly_demand AS
SELECT 
    hour,
    AVG(order_count) as avg_orders,
    MAX(order_count) as peak_orders,
    COUNT(*) as sample_days
FROM order_history_hourly
WHERE date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY hour
ORDER BY hour;

COMMENT ON TABLE achievements IS 'Driver achievements and badges earned';
COMMENT ON TABLE leaderboard IS 'Driver rankings and points system';
COMMENT ON TABLE proof_of_delivery IS 'Photo and signature proof of delivery';
COMMENT ON TABLE order_history_hourly IS 'Historical order data for ML predictions';
COMMENT ON TABLE demand_predictions IS 'AI-powered demand forecasts';
COMMENT ON TABLE tracking_links IS 'Shareable order tracking links';
COMMENT ON TABLE push_subscriptions IS 'Web push notification subscriptions';
COMMENT ON TABLE driver_reviews IS 'Customer ratings and reviews for drivers';
