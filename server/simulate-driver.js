/**
 * 🚗 DRIVER SIMULATOR - Makes Drivers Appear ONLINE
 * 
 * What this does:
 * - Connects as a driver via WebSocket
 * - Sends GPS location every 3 seconds
 * - Simulates driver moving around Bangalore
 * - Makes drivers show as "Active" on dashboard
 * 
 * How to use:
 * 1. Make sure backend is running (port 5001)
 * 2. Run: node simulate-driver.js
 * 3. Open dashboard - driver will show ONLINE with moving location!
 */

import { io } from 'socket.io-client';

// Configuration
const BACKEND_URL = 'http://localhost:5001';
const DRIVER_ID = 2; // Driver ID from database (Jane Driver)
const VEHICLE_ID = 1; // Vehicle ID from database

// Starting position (Indiranagar, Bangalore)
let currentLat = 12.9716;
let currentLng = 77.5946;
let heading = 90; // Direction in degrees (0-360)
let speed = 45; // km/h

console.log('🚗 Driver Simulator Starting...\n');
console.log(`📍 Driver ID: ${DRIVER_ID}`);
console.log(`🚙 Vehicle ID: ${VEHICLE_ID}`);
console.log(`📡 Connecting to: ${BACKEND_URL}/driver\n`);

// Connect to driver namespace
const socket = io(`${BACKEND_URL}/driver`, {
  transports: ['websocket'],
  reconnection: true,
});

// Connection events
socket.on('connect', () => {
  console.log('✅ Connected to server!');
  console.log(`🔗 Socket ID: ${socket.id}\n`);
  
  // Send initial location
  sendLocationUpdate();
  
  // Send location updates every 3 seconds
  setInterval(sendLocationUpdate, 3000);
});

socket.on('disconnect', () => {
  console.log('❌ Disconnected from server');
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
});

// Listen for responses from server
socket.on('location:updated', (data) => {
  console.log('✅ Location update confirmed:', data);
});

/**
 * Send location update to server
 */
function sendLocationUpdate() {
  // Simulate movement: update GPS coordinates
  // Move slightly in random direction
  const deltaLat = (Math.random() - 0.5) * 0.01; // ~1km movement
  const deltaLng = (Math.random() - 0.5) * 0.01;
  
  currentLat += deltaLat;
  currentLng += deltaLng;
  
  // Random heading change
  heading = (heading + (Math.random() - 0.5) * 30 + 360) % 360;
  
  // Random speed variation
  speed = 30 + Math.random() * 40; // 30-70 km/h
  
  // Create location data
  const locationData = {
    driverId: DRIVER_ID,
    latitude: currentLat,
    longitude: currentLng,
    speed: speed,
    heading: Math.round(heading),
    orderId: null,
  };
  
  // Send to server
  socket.emit('location:update', locationData);
  
  console.log(`📍 Location sent: (${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}) @ ${Math.round(speed)} km/h`);
}

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n\n🛑 Stopping driver simulator...');
  socket.disconnect();
  process.exit(0);
});

/**
 * 💡 HOW THIS WORKS:
 * 
 * 1. CONNECT:
 *    - Script connects to WebSocket server as a driver
 *    - Uses /driver namespace
 *    - Identifies as Driver ID 2 (Jane Driver)
 * 
 * 2. SEND GPS:
 *    - Every 3 seconds, sends current location
 *    - Simulates movement by slightly changing lat/lng
 *    - Includes speed, heading, timestamp
 * 
 * 3. BACKEND RECEIVES:
 *    - Backend gets location update
 *    - Stores in Redis (fast cache)
 *    - Stores in PostgreSQL (permanent)
 *    - Broadcasts to all admin dashboards
 * 
 * 4. DASHBOARD UPDATES:
 *    - Your browser receives update via WebSocket
 *    - React re-renders the map
 *    - Marker moves to new position
 *    - Driver shows as "Active" and "Online"
 * 
 * 5. RESULT:
 *    - Driver card changes from "Offline" to "Active"
 *    - Green dot appears on map
 *    - Map marker moves every 3 seconds
 *    - Speed and heading update in real-time
 * 
 * This simulates what will happen when you build the real driver app!
 */
