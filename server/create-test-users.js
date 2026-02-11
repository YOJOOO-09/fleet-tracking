import bcrypt from 'bcryptjs';
import pool from './src/db.js';

const createTestUsers = async () => {
  try {
    console.log('🔐 Creating test users with hashed passwords...\n');

    // Hash passwords
    const adminPassword = await bcrypt.hash('admin123', 10);
    const driverPassword = await bcrypt.hash('driver123', 10);
    const customerPassword = await bcrypt.hash('customer123', 10);

    // Update existing users with passwords and emails
    await pool.query(
      `UPDATE users SET 
        password = $1, 
        email = 'john@driver.com'
       WHERE id = 2`,
      [driverPassword]
    );
    console.log('✅ Updated John Driver (john@driver.com / driver123)');

    await pool.query(
      `UPDATE users SET 
        password = $1, 
        email = 'jane@driver.com'
       WHERE id = 3`,
      [driverPassword]
    );
    console.log('✅ Updated Jane Driver (jane@driver.com / driver123)');

    await pool.query(
      `UPDATE users SET 
        password = $1, 
        email = 'customer@test.com'
       WHERE id = 4`,
      [customerPassword]
    );
    console.log('✅ Updated Customer (customer@test.com / customer123)');

    // Create admin user
    const adminResult = await pool.query(
      `INSERT INTO users (name, email, password, phone, role, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET password = $3
       RETURNING id`,
      ['Admin User', 'admin@fleet.com', adminPassword, '+1234567890', 'admin', 'active']
    );
    console.log('✅ Created/Updated Admin User (admin@fleet.com / admin123)');

    console.log('\n🎉 Test users ready!');
    console.log('\n📋 Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('👨‍💼 Admin:');
    console.log('   Email: admin@fleet.com');
    console.log('   Password: admin123');
    console.log('\n🚗 Drivers:');
    console.log('   Email: john@driver.com');
    console.log('   Password: driver123');
    console.log('   ---');
    console.log('   Email: jane@driver.com');
    console.log('   Password: driver123');
    console.log('\n👤 Customer:');
    console.log('   Email: customer@test.com');
    console.log('   Password: customer123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test users:', error);
    process.exit(1);
  }
};

createTestUsers();
