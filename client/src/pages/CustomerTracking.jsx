import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import TrackingMap from '../components/customer/TrackingMap';
import OrderDetails from '../components/customer/OrderDetails';
import { useSocket } from '../hooks/useSocket';
import { getOrderById } from '../services/api';
import './CustomerTracking.css';

/**
 * 📦 CUSTOMER TRACKING PAGE
 * 
 * Public page where customers can track their order in real-time.
 * Shows:
 * - Order status (pending, assigned, picked_up, in_transit, delivered)
 * - Driver's live location on map
 * - Pickup and delivery locations
 * - Estimated time of arrival (ETA)
 * - Driver details (name, phone, vehicle)
 * 
 * URL: /track/:orderId
 * Example: /track/123
 */

function CustomerTracking() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Connect to customer WebSocket namespace
  const { socket, isConnected } = useSocket('/customer');
  
  // Default center for Bangalore
  const defaultCenter = { lat: 12.9716, lng: 77.5946 };
  
  // Fetch order details
  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        console.log(`📦 Fetching order ${orderId}...`);
        
        const response = await getOrderById(orderId);
        console.log('✅ Order loaded:', response.data);
        
        setOrder(response.data.data);
        setLoading(false);
      } catch (err) {
        console.error('❌ Error loading order:', err);
        setError(err.response?.data?.message || 'Failed to load order');
        setLoading(false);
      }
    };
    
    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);
  
  // Listen for driver location updates
  useEffect(() => {
    if (!socket || !orderId) return;
    
    console.log('🔌 Subscribing to order updates:', orderId);
    
    // Join order-specific room
    socket.emit('join:order', orderId);
    
    // Listen for delivery location updates
    socket.on('delivery:location:updated', (data) => {
      console.log('📍 Driver location updated:', data);
      
      if (data.orderId === parseInt(orderId)) {
        setDriverLocation({
          lat: data.location.latitude,
          lng: data.location.longitude,
          speed: data.speed,
          timestamp: Date.now(),
        });
      }
    });
    
    // Listen for order status updates
    socket.on('order:status:updated', (data) => {
      console.log('📊 Order status updated:', data);
      
      if (data.orderId === parseInt(orderId)) {
        setOrder((prev) => ({
          ...prev,
          status: data.status,
        }));
      }
    });
    
    // Cleanup
    return () => {
      console.log('🧹 Leaving order room:', orderId);
      socket.emit('leave:order', orderId);
      socket.off('delivery:location:updated');
      socket.off('order:status:updated');
    };
  }, [socket, orderId]);
  
  // Loading state
  if (loading) {
    return (
      <div className="tracking-page loading">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading order details...</p>
        </div>
      </div>
    );
  }
  
  // Error state
  if (error) {
    return (
      <div className="tracking-page error">
        <div className="error-card">
          <span className="error-icon">❌</span>
          <h2>Order Not Found</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      </div>
    );
  }
  
  // No order
  if (!order) {
    return (
      <div className="tracking-page error">
        <div className="error-card">
          <span className="error-icon">📦</span>
          <h2>Order Not Found</h2>
          <p>Please check your tracking link and try again.</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="tracking-page">
      {/* Header */}
      <header className="tracking-header">
        <div className="header-content">
          <h1>🚚 Track Your Order</h1>
          <div className="order-number">Order #{order.id}</div>
        </div>
        
        <div className="connection-status">
          {isConnected ? (
            <span className="status-badge connected">
              <span className="status-dot"></span>
              Live Tracking
            </span>
          ) : (
            <span className="status-badge disconnected">
              <span className="status-dot"></span>
              Connecting...
            </span>
          )}
        </div>
      </header>
      
      {/* Main Content */}
      <div className="tracking-content">
        {/* Map Section */}
        <div className="map-section">
          <TrackingMap
            order={order}
            driverLocation={driverLocation}
            defaultCenter={defaultCenter}
          />
        </div>
        
        {/* Details Section */}
        <div className="details-section">
          <OrderDetails
            order={order}
            driverLocation={driverLocation}
            isConnected={isConnected}
          />
        </div>
      </div>
    </div>
  );
}

export default CustomerTracking;
