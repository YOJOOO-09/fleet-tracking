import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LiveMap from '../map/LiveMap';
import DriverList from './DriverList';
import OrdersTable from './OrdersTable';
import { useSocket } from '../../hooks/useSocket';
import { getDrivers, getOrders, assignDriver, updateOrderStatus } from '../../services/api';
import './AdminDashboard.css';

/**
 * 🎛️ ADMIN DASHBOARD - The Control Center
 * 
 * What this component does:
 * - Shows a live map with all drivers
 * - Shows a sidebar with driver list
 * - Receives real-time updates via WebSocket
 * - Manages all the data (drivers, orders)
 * 
 * Component structure:
 * AdminDashboard (THIS COMPONENT)
 *  ├── Sidebar (left side)
 *  │    ├── Header
 *  │    └── DriverList
 *  └── LiveMap (right side)
 *       └── Markers for each driver
 * 
 * Data flow:
 * 1. Component mounts → Connect to WebSocket
 * 2. Fetch initial drivers from API
 * 3. Request live driver locations via WebSocket
 * 4. Receive updates → Update drivers state
 * 5. Pass drivers to LiveMap → Markers appear/move
 * 
 * Real-time magic:
 * - Driver moves → Backend sends update
 * - WebSocket receives update → Updates drivers array
 * - React re-renders → Marker moves on map!
 */

function AdminDashboard() {
  // ==================== STATE ====================
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [view, setView] = useState('drivers'); // 'drivers' or 'orders'
  
  // ==================== WEBSOCKET ====================
  /**
   * Connect to WebSocket
   * 
   * What happens:
   * 1. useSocket connects to /admin namespace
   * 2. Returns socket object and connection status
   * 3. Auto-disconnects when component unmounts
   */
  const { socket, isConnected } = useSocket('/admin');
  
  // ==================== FETCH INITIAL DATA ====================
  /**
   * Load drivers and orders from API when component mounts
   * 
   * Why use useEffect:
   * - Runs once when component first loads
   * - Fetches data from backend REST API
   * - Sets initial state
   */
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch drivers
        console.log('📡 Fetching drivers from API...');
        const driversResponse = await getDrivers();
        console.log('✅ Drivers loaded:', driversResponse.data);
        setDrivers(driversResponse.data.data || []);
        
        // Fetch orders
        console.log('📡 Fetching orders from API...');
        const ordersResponse = await getOrders();
        console.log('✅ Orders loaded:', ordersResponse.data);
        setOrders(ordersResponse.data.data || []);
        
        setLoading(false);
      } catch (err) {
        console.error('❌ Error fetching data:', err);
        setError(err.message);
        setLoading(false);
      }
    };
    
    fetchData();
  }, []); // Empty array = run once on mount
  
  // ==================== WEBSOCKET LISTENERS ====================
  /**
   * Set up WebSocket event listeners
   * 
   * What happens:
   * 1. When socket connects, request all drivers
   * 2. Listen for initial drivers data
   * 3. Listen for real-time location updates
   * 4. Update drivers state when updates arrive
   */
  useEffect(() => {
    if (!socket) return; // Wait for socket to connect
    
    console.log('🔌 Setting up WebSocket listeners...');
    
    // Request all drivers' live locations
    socket.emit('request:all:drivers');
    console.log('📤 Requested all drivers');
    
    // Listen for initial drivers data
    socket.on('drivers:data', (data) => {
      console.log('📥 Received drivers data:', data);
      console.log('📊 Current drivers state:', drivers);
      
      // Merge with existing drivers (add location data)
      setDrivers((prevDrivers) => {
        console.log('🔄 Merging with prev drivers:', prevDrivers);
        
        const merged = prevDrivers.map((driver) => {
          // Find matching live location data
          const liveData = data.find(d => d.driverId === driver.id);
          console.log(`🔍 Driver ${driver.id}: Found liveData?`, liveData);
          
          if (liveData) {
            const updated = {
              ...driver,
              lat: liveData.lat,
              lng: liveData.lng,
              speed: liveData.speed,
              heading: liveData.heading,
              timestamp: liveData.timestamp,
            };
            console.log('✅ Updated driver:', updated);
            return updated;
          }
          console.log('❌ No liveData for driver:', driver);
          return driver;
        });
        
        console.log('🎯 Final merged drivers:', merged);
        return merged;
      });
    });
    
    // Listen for real-time location updates
    socket.on('driver:location:updated', (data) => {
      console.log('📍 Driver location updated:', data);
      console.log('📊 Current drivers before update:', drivers);
      
      // Update the specific driver in the array
      setDrivers((prevDrivers) => {
        console.log('🔄 Updating driver in array, prevDrivers:', prevDrivers);
        
        // Check if driver exists in array
        const existsIndex = prevDrivers.findIndex(d => d.id === data.driverId);
        console.log(`🔍 Looking for driver ${data.driverId}, found at index:`, existsIndex);
        
        if (existsIndex !== -1) {
          // Update existing driver
          const newDrivers = [...prevDrivers];
          newDrivers[existsIndex] = {
            ...newDrivers[existsIndex],
            lat: data.lat,
            lng: data.lng,
            speed: data.speed,
            heading: data.heading,
            timestamp: data.timestamp,
          };
          console.log('✅ Updated driver at index', existsIndex, ':', newDrivers[existsIndex]);
          return newDrivers;
        } else {
          console.log('⚠️ Driver not found in array, adding new driver');
          // Add new driver
          return [...prevDrivers, {
            id: data.driverId,
            driverId: data.driverId,
            lat: data.lat,
            lng: data.lng,
            speed: data.speed,
            heading: data.heading,
            timestamp: data.timestamp,
          }];
        }
      });
    });
    
    // Cleanup function - remove listeners when component unmounts
    return () => {
      console.log('🧹 Cleaning up WebSocket listeners...');
      socket.off('drivers:data');
      socket.off('driver:location:updated');
    };
  }, [socket]); // Re-run if socket changes
  
  // ==================== EVENT HANDLERS ====================
  /**
   * Handle driver selection from map or list
   */
  const handleDriverClick = (driver) => {
    console.log('Driver selected:', driver);
    setSelectedDriver(driver);
    setSelectedOrder(null); // Clear order selection
  };
  
  /**
   * Handle order selection from table
   */
  const handleOrderSelect = (order) => {
    console.log('Order selected:', order);
    setSelectedOrder(order);
    setSelectedDriver(null); // Clear driver selection
  };
  
  /**
   * Handle assign driver to order
   */
  const handleAssignDriver = async (orderId, driverId, vehicleId) => {
    try {
      console.log('📤 Assigning driver to order:', { orderId, driverId, vehicleId });
      
      await assignDriver(orderId, driverId, vehicleId);
      
      // Refresh orders
      const ordersResponse = await getOrders();
      setOrders(ordersResponse.data.data || []);
      
      console.log('✅ Driver assigned successfully!');
      alert('Driver assigned successfully!');
    } catch (err) {
      console.error('❌ Error assigning driver:', err);
      alert('Failed to assign driver: ' + err.message);
    }
  };
  
  /**
   * Handle order status update
   */
  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      console.log('📤 Updating order status:', { orderId, newStatus });
      
      await updateOrderStatus(orderId, newStatus);
      
      // Refresh orders
      const ordersResponse = await getOrders();
      setOrders(ordersResponse.data.data || []);
      
      console.log('✅ Order status updated!');
    } catch (err) {
      console.error('❌ Error updating status:', err);
      alert('Failed to update status: ' + err.message);
    }
  };
  
  // ==================== RENDER ====================
  
  // Loading state
  if (loading) {
    return (
      <div className="admin-dashboard loading">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }
  
  // Error state
  if (error) {
    return (
      <div className="admin-dashboard error">
        <div className="error-message">
          <h2>❌ Error Loading Dashboard</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Reload Page</button>
        </div>
      </div>
    );
  }
  
  // Main dashboard
  return (
    <div className="admin-dashboard">
      {/* 
        SIDEBAR - Left side panel
        
        Contains:
        - Header with title and stats
        - Connection status indicator
        - List of all drivers
        - List of all orders (future)
      */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>🚚 Fleet Tracker</h1>
          <div className="connection-status">
            <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
            <span className="status-text">
              {isConnected ? 'Connected' : 'Connecting...'}
            </span>
          </div>
          <button 
            onClick={() => navigate('/advanced-analytics')}
            style={{
              marginTop: '10px',
              width: '100%',
              padding: '10px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
          >
            📊 Advanced Analytics
          </button>
        </div>
        
        <div className="sidebar-stats">
          <div className="stat-card">
            <span className="stat-number">{drivers.length}</span>
            <span className="stat-label">Total Drivers</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">
              {drivers.filter(d => d.lat && d.lng).length}
            </span>
            <span className="stat-label">Active Now</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">{orders.length}</span>
            <span className="stat-label">Total Orders</span>
          </div>
        </div>
        
        {/* View Tabs */}
        <div className="view-tabs">
          <button 
            className={`tab-btn ${view === 'drivers' ? 'active' : ''}`}
            onClick={() => setView('drivers')}
          >
            🚗 Drivers
          </button>
          <button 
            className={`tab-btn ${view === 'orders' ? 'active' : ''}`}
            onClick={() => setView('orders')}
          >
            📦 Orders
          </button>
        </div>
        
        <div className="sidebar-content">
          {view === 'drivers' ? (
            <DriverList 
              drivers={drivers}
              selectedDriver={selectedDriver}
              onDriverClick={handleDriverClick}
            />
          ) : (
            <OrdersTable
              orders={orders}
              drivers={drivers}
              onOrderSelect={handleOrderSelect}
              onAssignDriver={handleAssignDriver}
              onUpdateStatus={handleUpdateStatus}
            />
          )}
        </div>
      </aside>
      
      {/* 
        MAP AREA - Right side
        
        Shows:
        - Interactive map with all driver markers
        - Real-time position updates
        - Click markers to see details
      */}
      <main className="map-area">
        <LiveMap 
          drivers={drivers.map(d => ({
            ...d,
            driverId: d.id,
          }))}
          selectedOrder={selectedOrder}
          onDriverClick={handleDriverClick}
        />
      </main>
    </div>
  );
}

export default AdminDashboard;

/**
 * 💡 HOW THIS ALL WORKS TOGETHER:
 * 
 * INITIALIZATION (When component loads):
 * 1. Component mounts
 * 2. useSocket connects to /admin namespace
 * 3. useEffect fetches drivers from REST API
 * 4. Drivers appear in sidebar (no locations yet)
 * 5. socket.emit('request:all:drivers') asks for live locations
 * 6. Backend responds with current driver locations
 * 7. Locations added to drivers → Markers appear on map!
 * 
 * REAL-TIME UPDATES (Ongoing):
 * 1. Driver moves (sends GPS from phone)
 * 2. Backend receives location
 * 3. Backend broadcasts to all admin connections
 * 4. socket.on('driver:location:updated') receives update
 * 5. setDrivers updates the specific driver
 * 6. React re-renders LiveMap
 * 7. Marker smoothly moves to new position!
 * 
 * USER INTERACTIONS:
 * 1. Click marker on map → handleDriverClick called
 * 2. Click driver in sidebar → handleDriverClick called
 * 3. selectedDriver state updates
 * 4. Sidebar highlights the driver
 * 5. Map overlay shows driver details
 * 
 * That's the entire flow! Simple but powerful! 🚀
 */
