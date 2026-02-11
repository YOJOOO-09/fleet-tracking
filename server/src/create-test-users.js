import bcrypt from 'bcryptjs';
import pool from './db.js';

/**
 * Script to create test users with hashed passwords
 * Run: node server/src/create-test-users.js
 */

const testUsers = [
  {
    name: 'Admin User',
    email: 'admin@fleet.com',
    password: 'admin123',
    phone: '+1234567890',
    role: 'admin'
  },
  {
    name: 'John Driver',
    email: 'driver@fleet.com',
    password: 'driver123',
    phone: '+1234567891',
    role: 'driver'
  },
  {
    name: 'Jane Customer',
    email: 'customer@fleet.com',
    password: 'customer123',
    phone: '+1234567892',
    role: 'customer'
  }
];

async function createTestUsers() {
  try {
    console.log('🔑 Creating test users...\n');

    for (const userData of testUsers) {
      // Check if user already exists
      const existing = await pool.query(
        'SELECT id, email FROM users WHERE email = $1',
        [userData.email]
      );

      if (existing.rows.length > 0) {
        console.log(`⚠️  User ${userData.email} already exists (ID: ${existing.rows[0].id})`);
        
        // Update password for existing user
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        await pool.query(
          'UPDATE users SET password_hash = $1 WHERE email = $2',
          [hashedPassword, userData.email]
        );
        console.log(`   ✅ Password updated for ${userData.email}\n`);
        continue;
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      // Create user
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, phone, role, is_active)
         VALUES ($1, $2, $3, $4, $5, true)
         RETURNING id, name, email, role`,
        [userData.name, userData.email, hashedPassword, userData.phone, userData.role]
      );

      const user = result.rows[0];
      console.log(`✅ Created: ${user.name} (${user.role})`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Password: ${userData.password}`);
      console.log(`   ID: ${user.id}\n`);
    }

    console.log('🎉 Test users created successfully!\n');
    console.log('📋 Login Credentials:');
    console.log('   Admin:    admin@fleet.com    / admin123');
    console.log('   Driver:   driver@fleet.com   / driver123');
    console.log('   Customer: customer@fleet.com / customer123');
    console.log('\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test users:', error);
    process.exit(1);
  }
}

createTestUsers();
