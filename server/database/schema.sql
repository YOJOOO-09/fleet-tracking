-- Fleet Tracker Database Schema
-- Run this file to create all necessary tables

-- Drop existing tables (careful in production!)
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS routes CASCADE;
DROP TABLE IF EXISTS location_history CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table (drivers, admins, customers)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('driver', 'admin', 'customer')) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles table
CREATE TABLE vehicles (
    id SERIAL PRIMARY KEY,
    vehicle_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_type VARCHAR(50) NOT NULL, -- 'bike', 'mini-truck', 'truck'
    capacity_kg DECIMAL(10, 2),
    status VARCHAR(20) DEFAULT 'available', -- 'available', 'busy', 'offline', 'maintenance'
    driver_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    driver_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
    
    -- Pickup details
    pickup_address TEXT NOT NULL,
    pickup_lat DECIMAL(10, 8) NOT NULL,
    pickup_lng DECIMAL(11, 8) NOT NULL,
    
    -- Delivery details
    delivery_address TEXT NOT NULL,
    delivery_lat DECIMAL(10, 8) NOT NULL,
    delivery_lng DECIMAL(11, 8) NOT NULL,
    
    -- Order info
    weight_kg DECIMAL(10, 2),
    distance_km DECIMAL(10, 2),
    estimated_duration_mins INTEGER,
    actual_duration_mins INTEGER,
    
    -- Status
    status VARCHAR(30) DEFAULT 'pending',
    -- Possible statuses: 'pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_at TIMESTAMP,
    picked_up_at TIMESTAMP,
    delivered_at TIMESTAMP,
    cancelled_at TIMESTAMP,
    
    -- Pricing
    price DECIMAL(10, 2),
    payment_status VARCHAR(20) DEFAULT 'pending' -- 'pending', 'paid', 'failed'
);

-- Location history (for replay feature and analytics)
CREATE TABLE location_history (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    speed_kmph DECIMAL(5, 2) DEFAULT 0,
    heading DECIMAL(5, 2), -- Direction in degrees (0-360)
    accuracy_meters DECIMAL(8, 2), -- GPS accuracy
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Routes table (optimized routes calculated by backend)
CREATE TABLE routes (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    route_polyline TEXT, -- Encoded polyline for map display
    waypoints JSONB, -- Array of coordinates [{lat, lng}, ...]
    distance_meters INTEGER,
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'order_assigned', 'driver_arrived', 'order_delivered', etc.
    title VARCHAR(200) NOT NULL,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    metadata JSONB, -- Additional data like order_id, driver_id, etc.
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_driver ON orders(driver_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

CREATE INDEX idx_vehicles_status ON vehicles(status);
CREATE INDEX idx_vehicles_driver ON vehicles(driver_id);

CREATE INDEX idx_location_history_driver ON location_history(driver_id, timestamp DESC);
CREATE INDEX idx_location_history_order ON location_history(order_id, timestamp DESC);

CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Insert sample data for testing
INSERT INTO users (name, email, phone, password_hash, role) VALUES
('Admin User', 'admin@fleet.com', '1234567890', '$2a$10$hash', 'admin'),
('John Driver', 'driver1@fleet.com', '9876543210', '$2a$10$hash', 'driver'),
('Jane Driver', 'driver2@fleet.com', '9876543211', '$2a$10$hash', 'driver'),
('Customer One', 'customer1@fleet.com', '9876543212', '$2a$10$hash', 'customer');

INSERT INTO vehicles (vehicle_number, vehicle_type, capacity_kg, status, driver_id) VALUES
('KA01AB1234', 'truck', 1000.00, 'available', 2),
('KA02CD5678', 'bike', 50.00, 'available', 3);

INSERT INTO orders (order_number, customer_id, pickup_address, pickup_lat, pickup_lng, 
                   delivery_address, delivery_lat, delivery_lng, weight_kg, status, price) VALUES
('ORD001', 4, 'Koramangala, Bangalore', 12.9352, 77.6245, 
 'Indiranagar, Bangalore', 12.9716, 77.6412, 25.50, 'pending', 150.00);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
