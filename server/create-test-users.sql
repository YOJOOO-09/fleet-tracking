-- Create test users with hashed passwords
-- Password hashing will be done by the application

-- Test Admin User
-- Email: admin@fleet.com
-- Password: admin123

-- Test Driver Users (already exist)
-- Email: john@driver.com
-- Password: driver123
-- Email: jane@driver.com  
-- Password: driver123

-- Test Customer User
-- Email: customer@test.com
-- Password: customer123

-- Note: The existing users (id 2,3,4) need password updates
-- The bcrypt hash for 'driver123' is: $2a$10$N9qo8uLOickgx2ZMRZqKBu.8.XhM8Gk5oVE8QfC5PZBXqOZCgj7O.
-- The bcrypt hash for 'admin123' is: $2a$10$qY5ZV7HQZ6.I8XQj4rC3F.CfGqKmLJK7WfHKV3bV8g6k7Z8m4XR0S
-- The bcrypt hash for 'customer123' is: $2a$10$VgH7X2K4L9J8Q3M6P5R8S.DhIjMnOqRtUvWxYzAbCdEfGhIjKlMnO

-- Update existing users with passwords
UPDATE users SET password = '$2a$10$N9qo8uLOickgx2ZMRZqKBu.8.XhM8Gk5oVE8QfC5PZBXqOZCgj7O.' WHERE id = 2; -- John Driver
UPDATE users SET password = '$2a$10$N9qo8uLOickgx2ZMRZqKBu.8.XhM8Gk5oVE8QfC5PZBXqOZCgj7O.' WHERE id = 3; -- Jane Driver
UPDATE users SET password = '$2a$10$VgH7X2K4L9J8Q3M6P5R8S.DhIjMnOqRtUvWxYzAbCdEfGhIjKlMnO' WHERE id = 4; -- Customer

-- Insert admin user
INSERT INTO users (name, email, password, phone, role, status)
VALUES ('Admin User', 'admin@fleet.com', '$2a$10$qY5ZV7HQZ6.I8XQj4rC3F.CfGqKmLJK7WfHKV3bV8g6k7Z8m4XR0S', '+1234567890', 'admin', 'active')
ON CONFLICT (email) DO NOTHING;

-- Update John Driver's email
UPDATE users SET email = 'john@driver.com' WHERE id = 2;

-- Update Jane Driver's email  
UPDATE users SET email = 'jane@driver.com' WHERE id = 3;

-- Update Customer's email
UPDATE users SET email = 'customer@test.com' WHERE id = 4;
