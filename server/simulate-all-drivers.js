/**
 * 🚗🚗 MULTI-DRIVER SIMULATOR - Makes ALL Drivers ONLINE
 * 
 * Simulates multiple drivers moving around at once!
 */

import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5001';

// Driver configurations
const drivers = [
  {
    id: 2,
    name: 'Jane Driver',
    vehicleId: 1,
    startLat: 12.9716,
    startLng: 77.5946,
    color: '🔵',
  },
  {
    id: 3,
    name: 'John Driver',
    vehicleId: 2,
    startLat: 12.9352,
    startLng: 77.6245,
    color: '🟢',
  },
];

console.log('🚗🚗 Multi-Driver Simulator Starting...\n');

// Create a driver simulator for each driver
drivers.forEach((driver) => {
  simulateDriver(driver);
});

function simulateDriver(config) {
  let currentLat = config.startLat;
  let currentLng = config.startLng;
  let heading = Math.random() * 360;
  let speed = 40 + Math.random() * 30;
  
  const socket = io(`${BACKEND_URL}/driver`, {
    transports: ['websocket'],
    reconnection: true,
  });
  
  socket.on('connect', () => {
    console.log(`${config.color} ${config.name} (ID:${config.id}) - CONNECTED`);
    
    // Send initial location
    sendLocation();
    
    // Update every 3 seconds
    setInterval(sendLocation, 3000);
  });
  
  socket.on('disconnect', () => {
    console.log(`${config.color} ${config.name} - DISCONNECTED`);
  });
  
  function sendLocation() {
    // Simulate movement
    const deltaLat = (Math.random() - 0.5) * 0.008;
    const deltaLng = (Math.random() - 0.5) * 0.008;
    
    currentLat += deltaLat;
    currentLng += deltaLng;
    heading = (heading + (Math.random() - 0.5) * 20 + 360) % 360;
    speed = 30 + Math.random() * 50;
    
    const locationData = {
      driverId: config.id,
      latitude: currentLat,
      longitude: currentLng,
      speed: speed,
      heading: Math.round(heading),
      orderId: null,
    };
    
    socket.emit('location:update', locationData);
    
    console.log(
      `${config.color} ${config.name}: (${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}) @ ${Math.round(speed)} km/h`
    );
  }
}

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n🛑 Stopping all drivers...');
  process.exit(0);
});
