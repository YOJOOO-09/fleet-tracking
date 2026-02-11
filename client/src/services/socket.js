import { io } from 'socket.io-client';

/**
 * ⚡ WEBSOCKET SERVICE - Real-Time Communication
 * 
 * What this file does:
 * - Creates WebSocket connections to backend
 * - Handles real-time events (driver location updates, etc.)
 * - Manages connection lifecycle
 * 
 * Why we need this:
 * - REST APIs are request-response (you ask, you get answer)
 * - WebSockets are persistent connections (server can push updates anytime)
 * - Perfect for real-time tracking!
 * 
 * Flow:
 * 1. Component calls createSocket('/admin')
 * 2. Connection established to backend
 * 3. Server sends updates → socket.on('event', callback)
 * 4. Component receives updates instantly!
 */

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5001';

/**
 * Create a WebSocket connection to a specific namespace
 * 
 * @param {string} namespace - The namespace to connect to ('/admin', '/driver', '/customer')
 * @param {object} options - Additional socket.io options
 * @returns {Socket} Socket.io client instance
 * 
 * Usage:
 * const socket = createSocket('/admin');
 * socket.on('driver:location:updated', (data) => {
 *   console.log('Driver moved!', data);
 * });
 */
export const createSocket = (namespace = '/', options = {}) => {
  const defaultOptions = {
    transports: ['websocket'], // Use WebSocket transport
    reconnection: true, // Auto-reconnect if disconnected
    reconnectionAttempts: 5, // Try 5 times
    reconnectionDelay: 1000, // Wait 1 second between attempts
    timeout: 10000, // 10 second timeout
  };

  const socket = io(`${SOCKET_URL}${namespace}`, {
    ...defaultOptions,
    ...options,
  });

  // Log connection events for debugging
  socket.on('connect', () => {
    console.log(`✅ WebSocket connected to ${namespace}`);
    console.log(`Socket ID: ${socket.id}`);
  });

  socket.on('disconnect', (reason) => {
    console.log(`❌ WebSocket disconnected from ${namespace}`);
    console.log(`Reason: ${reason}`);
  });

  socket.on('connect_error', (error) => {
    console.error(`🔥 WebSocket connection error on ${namespace}:`, error.message);
  });

  socket.on('error', (error) => {
    console.error(`🔥 WebSocket error on ${namespace}:`, error);
  });

  return socket;
};

/**
 * ADMIN SOCKET
 * 
 * Events you can listen to:
 * - 'drivers:data' → Receive all drivers' data
 * - 'driver:location:updated' → A driver moved
 * 
 * Events you can emit:
 * - 'request:all:drivers' → Ask for all drivers
 * 
 * Usage in component:
 * const socket = createAdminSocket();
 * socket.on('driver:location:updated', (driver) => {
 *   updateDriverOnMap(driver);
 * });
 */
export const createAdminSocket = (options = {}) => {
  return createSocket('/admin', options);
};

/**
 * DRIVER SOCKET
 * 
 * Events you can listen to:
 * - 'location:update:success' → Location sent successfully
 * - 'error' → Something went wrong
 * 
 * Events you can emit:
 * - 'driver:authenticate' → Login as driver
 * - 'location:update' → Send current GPS position
 * 
 * Usage in component:
 * const socket = createDriverSocket();
 * socket.emit('driver:authenticate', { driverId: 2 });
 * socket.emit('location:update', {
 *   driverId: 2,
 *   latitude: 12.9716,
 *   longitude: 77.5946,
 *   speed: 45,
 *   heading: 90,
 *   orderId: 1
 * });
 */
export const createDriverSocket = (options = {}) => {
  return createSocket('/driver', options);
};

/**
 * CUSTOMER SOCKET
 * 
 * Events you can listen to:
 * - 'order:initial:data' → Get order details when you join
 * - 'delivery:location:updated' → Driver location update
 * - 'error' → Something went wrong
 * 
 * Events you can emit:
 * - 'track:order' → Start tracking an order
 * 
 * Usage in component:
 * const socket = createCustomerSocket();
 * socket.emit('track:order', { orderId: 1 });
 * socket.on('delivery:location:updated', (data) => {
 *   updateDriverLocation(data.location);
 * });
 */
export const createCustomerSocket = (options = {}) => {
  return createSocket('/customer', options);
};

/**
 * Helper function to disconnect a socket
 * 
 * @param {Socket} socket - The socket to disconnect
 * 
 * Usage:
 * disconnectSocket(socket);
 */
export const disconnectSocket = (socket) => {
  if (socket && socket.connected) {
    socket.disconnect();
    console.log('🔌 Socket disconnected');
  }
};

/**
 * EXAMPLE USAGE IN A REACT COMPONENT:
 * 
 * import { useEffect, useState } from 'react';
 * import { createAdminSocket, disconnectSocket } from './services/socket';
 * 
 * function AdminDashboard() {
 *   const [drivers, setDrivers] = useState([]);
 *   const [socket, setSocket] = useState(null);
 * 
 *   useEffect(() => {
 *     // Create socket when component mounts
 *     const adminSocket = createAdminSocket();
 *     setSocket(adminSocket);
 * 
 *     // Request all drivers
 *     adminSocket.emit('request:all:drivers');
 * 
 *     // Listen for initial data
 *     adminSocket.on('drivers:data', (data) => {
 *       console.log('Got all drivers:', data);
 *       setDrivers(data);
 *     });
 * 
 *     // Listen for real-time updates
 *     adminSocket.on('driver:location:updated', (driver) => {
 *       console.log('Driver moved:', driver);
 *       // Update the driver in the list
 *       setDrivers((prev) =>
 *         prev.map((d) =>
 *           d.driverId === driver.driverId ? { ...d, ...driver } : d
 *         )
 *       );
 *     });
 * 
 *     // Cleanup when component unmounts
 *     return () => {
 *       disconnectSocket(adminSocket);
 *     };
 *   }, []);
 * 
 *   return (
 *     <div>
 *       <h1>Drivers: {drivers.length}</h1>
 *       {drivers.map((driver) => (
 *         <div key={driver.driverId}>
 *           Driver {driver.driverId}: {driver.lat}, {driver.lng}
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 */

export default {
  createSocket,
  createAdminSocket,
  createDriverSocket,
  createCustomerSocket,
  disconnectSocket,
};
