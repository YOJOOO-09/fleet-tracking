#!/usr/bin/env node
/**
 * 🔧 Test Admin WebSocket Connection
 * 
 * This script connects as an admin and requests driver data
 * to verify the WebSocket events are working properly.
 */

import { io } from 'socket.io-client';

console.log('🔧 Testing Admin WebSocket...\n');

// Connect to admin namespace
const adminSocket = io('http://localhost:5001/admin', {
  transports: ['websocket'],
  reconnection: false
});

// Connection handlers
adminSocket.on('connect', () => {
  console.log('✅ Connected to /admin namespace');
  console.log(`   Socket ID: ${adminSocket.id}\n`);
  
  // Request all drivers
  console.log('📤 Requesting all drivers...');
  adminSocket.emit('request:all:drivers');
});

adminSocket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
  process.exit(1);
});

// Listen for drivers data
adminSocket.on('drivers:data', (drivers) => {
  console.log(`\n📥 Received ${drivers.length} drivers:\n`);
  
  drivers.forEach((driver, index) => {
    console.log(`   Driver ${index + 1}:`);
    console.log(`   - ID: ${driver.driverId}`);
    console.log(`   - Location: (${driver.lat.toFixed(4)}, ${driver.lng.toFixed(4)})`);
    console.log(`   - Speed: ${driver.speed.toFixed(0)} km/h`);
    console.log(`   - Heading: ${driver.heading}°`);
    console.log(`   - Timestamp: ${new Date(driver.timestamp).toLocaleString()}`);
    console.log('');
  });
  
  console.log('✅ SUCCESS! Admin WebSocket is working correctly.\n');
  console.log('Now listening for real-time updates...\n');
});

// Listen for real-time updates
adminSocket.on('driver:location:updated', (data) => {
  console.log(`📍 [${new Date().toLocaleTimeString()}] Driver ${data.driverId} moved to (${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}) @ ${data.speed.toFixed(0)} km/h`);
});

// Keep alive for 30 seconds to see updates
setTimeout(() => {
  console.log('\n⏱️  Test completed. Disconnecting...');
  adminSocket.disconnect();
  process.exit(0);
}, 30000);

console.log('⏳ Waiting for response (will timeout in 30 seconds)...\n');
