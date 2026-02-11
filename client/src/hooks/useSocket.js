import { useEffect, useState, useRef } from 'react';
import { createSocket, disconnectSocket } from '../services/socket';

/**
 * 🪝 CUSTOM HOOK - useSocket
 * 
 * What is a custom hook?
 * - A reusable function that uses React hooks
 * - Starts with "use" (useSocket, useState, useEffect)
 * - Contains logic that multiple components can share
 * 
 * What this hook does:
 * - Creates WebSocket connection
 * - Manages connection lifecycle
 * - Provides socket instance to component
 * - Auto-disconnects when component unmounts
 * 
 * Why we need this:
 * - Don't repeat WebSocket setup code in every component
 * - Automatic cleanup (prevents memory leaks!)
 * - Easier to use than raw socket.io
 * 
 * @param {string} namespace - The namespace to connect to ('/admin', '/driver', '/customer')
 * @returns {Socket|null} Socket.io client instance or null if not connected
 * 
 * Usage in component:
 * const socket = useSocket('/admin');
 * 
 * if (!socket) return <div>Connecting...</div>;
 * 
 * socket.on('some-event', (data) => {
 *   console.log('Received:', data);
 * });
 */
export const useSocket = (namespace = '/') => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    console.log(`🔌 Initializing WebSocket connection to ${namespace}...`);
    
    // Create socket connection
    const newSocket = createSocket(namespace);
    socketRef.current = newSocket;
    setSocket(newSocket);

    // Listen for connection events
    newSocket.on('connect', () => {
      console.log(`✅ Connected to ${namespace}`);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log(`❌ Disconnected from ${namespace}`);
      setIsConnected(false);
    });

    // Cleanup function - runs when component unmounts or namespace changes
    return () => {
      console.log(`🔌 Cleaning up WebSocket connection to ${namespace}...`);
      disconnectSocket(newSocket);
      setSocket(null);
      setIsConnected(false);
    };
  }, [namespace]); // Re-run if namespace changes

  return { socket, isConnected };
};

/**
 * EXAMPLE USAGE:
 * 
 * function AdminDashboard() {
 *   const { socket, isConnected } = useSocket('/admin');
 *   const [drivers, setDrivers] = useState([]);
 * 
 *   useEffect(() => {
 *     if (!socket) return; // Wait for socket to connect
 * 
 *     // Request all drivers
 *     socket.emit('request:all:drivers');
 * 
 *     // Listen for updates
 *     socket.on('drivers:data', (data) => {
 *       setDrivers(data);
 *     });
 * 
 *     socket.on('driver:location:updated', (driver) => {
 *       setDrivers((prev) =>
 *         prev.map((d) =>
 *           d.driverId === driver.driverId ? { ...d, ...driver } : d
 *         )
 *       );
 *     });
 * 
 *     // Cleanup listeners when component unmounts
 *     return () => {
 *       socket.off('drivers:data');
 *       socket.off('driver:location:updated');
 *     };
 *   }, [socket]);
 * 
 *   if (!isConnected) {
 *     return <div>Connecting to server...</div>;
 *   }
 * 
 *   return (
 *     <div>
 *       <h1>Admin Dashboard</h1>
 *       <p>Drivers: {drivers.length}</p>
 *     </div>
 *   );
 * }
 */

export default useSocket;
