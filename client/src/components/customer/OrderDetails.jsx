import React, { useEffect, useState } from 'react';
import './OrderDetails.css';

/**
 * 📋 ORDER DETAILS COMPONENT
 * 
 * Shows order information and delivery status timeline
 */

function OrderDetails({ order, driverLocation, isConnected }) {
  const [eta, setEta] = useState(null);
  
  // Calculate ETA based on distance and speed
  useEffect(() => {
    if (!driverLocation || !order) return;
    
    // Calculate distance between driver and delivery location
    const distance = calculateDistance(
      driverLocation.lat,
      driverLocation.lng,
      order.delivery_latitude,
      order.delivery_longitude
    );
    
    // Calculate ETA (assuming average speed of 40 km/h in traffic)
    const speed = driverLocation.speed || 40;
    const timeInHours = distance / speed;
    const timeInMinutes = Math.round(timeInHours * 60);
    
    setEta(timeInMinutes);
  }, [driverLocation, order]);
  
  // Haversine formula to calculate distance between two coordinates
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };
  
  const toRad = (degrees) => {
    return (degrees * Math.PI) / 180;
  };
  
  // Get status display info
  const getStatusInfo = (status) => {
    const statusMap = {
      pending: {
        icon: '⏳',
        label: 'Order Pending',
        color: '#f59e0b',
        description: 'Waiting for driver assignment',
      },
      assigned: {
        icon: '👤',
        label: 'Driver Assigned',
        color: '#3b82f6',
        description: 'Driver is on the way to pickup',
      },
      picked_up: {
        icon: '📦',
        label: 'Order Picked Up',
        color: '#8b5cf6',
        description: 'Driver has picked up your order',
      },
      in_transit: {
        icon: '🚛',
        label: 'In Transit',
        color: '#06b6d4',
        description: 'Order is on the way to you',
      },
      delivered: {
        icon: '✅',
        label: 'Delivered',
        color: '#10b981',
        description: 'Order has been delivered',
      },
    };
    
    return statusMap[status] || statusMap.pending;
  };
  
  const statusInfo = getStatusInfo(order.status);
  
  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  
  return (
    <div className="order-details">
      {/* Status Banner */}
      <div className="status-banner" style={{ backgroundColor: statusInfo.color }}>
        <span className="status-icon">{statusInfo.icon}</span>
        <div className="status-info">
          <h2>{statusInfo.label}</h2>
          <p>{statusInfo.description}</p>
        </div>
      </div>
      
      {/* ETA Card */}
      {driverLocation && order.status === 'in_transit' && eta && (
        <div className="eta-card">
          <div className="eta-icon">⏰</div>
          <div className="eta-info">
            <span className="eta-label">Estimated Arrival</span>
            <span className="eta-time">
              {eta < 60 ? `${eta} minutes` : `${Math.floor(eta / 60)}h ${eta % 60}m`}
            </span>
          </div>
        </div>
      )}
      
      {/* Driver Info */}
      {order.driver && (
        <div className="info-card driver-card">
          <h3>👤 Your Driver</h3>
          <div className="driver-info">
            <div className="driver-avatar">
              {order.driver.name.charAt(0)}
            </div>
            <div className="driver-details">
              <div className="driver-name">{order.driver.name}</div>
              <div className="driver-phone">📞 {order.driver.phone || 'Not available'}</div>
              {order.driver.vehicle && (
                <div className="driver-vehicle">
                  🚚 {order.driver.vehicle.license_plate} • {order.driver.vehicle.model}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Addresses */}
      <div className="info-card addresses-card">
        <h3>📍 Delivery Details</h3>
        
        <div className="address-item">
          <span className="address-icon pickup">📍</span>
          <div className="address-details">
            <div className="address-label">Pickup</div>
            <div className="address-text">{order.pickup_address}</div>
          </div>
        </div>
        
        <div className="address-divider"></div>
        
        <div className="address-item">
          <span className="address-icon delivery">🎯</span>
          <div className="address-details">
            <div className="address-label">Delivery</div>
            <div className="address-text">{order.delivery_address}</div>
          </div>
        </div>
      </div>
      
      {/* Order Timeline */}
      <div className="info-card timeline-card">
        <h3>📅 Order Timeline</h3>
        
        <div className="timeline">
          <div className={`timeline-item ${order.status !== 'pending' ? 'completed' : 'active'}`}>
            <div className="timeline-icon">⏳</div>
            <div className="timeline-content">
              <div className="timeline-title">Order Placed</div>
              <div className="timeline-time">{formatDate(order.created_at)}</div>
            </div>
          </div>
          
          {order.status !== 'pending' && (
            <div className={`timeline-item ${['picked_up', 'in_transit', 'delivered'].includes(order.status) ? 'completed' : 'active'}`}>
              <div className="timeline-icon">👤</div>
              <div className="timeline-content">
                <div className="timeline-title">Driver Assigned</div>
                <div className="timeline-time">
                  {order.assigned_at ? formatDate(order.assigned_at) : 'Just now'}
                </div>
              </div>
            </div>
          )}
          
          {['picked_up', 'in_transit', 'delivered'].includes(order.status) && (
            <div className={`timeline-item ${['in_transit', 'delivered'].includes(order.status) ? 'completed' : 'active'}`}>
              <div className="timeline-icon">📦</div>
              <div className="timeline-content">
                <div className="timeline-title">Order Picked Up</div>
                <div className="timeline-time">
                  {order.picked_up_at ? formatDate(order.picked_up_at) : 'Just now'}
                </div>
              </div>
            </div>
          )}
          
          {['in_transit', 'delivered'].includes(order.status) && (
            <div className={`timeline-item ${order.status === 'delivered' ? 'completed' : 'active'}`}>
              <div className="timeline-icon">🚛</div>
              <div className="timeline-content">
                <div className="timeline-title">In Transit</div>
                <div className="timeline-time">
                  {order.in_transit_at ? formatDate(order.in_transit_at) : 'Just now'}
                </div>
              </div>
            </div>
          )}
          
          {order.status === 'delivered' && (
            <div className="timeline-item completed">
              <div className="timeline-icon">✅</div>
              <div className="timeline-content">
                <div className="timeline-title">Delivered</div>
                <div className="timeline-time">
                  {order.delivered_at ? formatDate(order.delivered_at) : 'Just now'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Live Status Indicator */}
      {isConnected && order.status !== 'delivered' && (
        <div className="live-indicator">
          <span className="pulse-dot"></span>
          <span>Live tracking active</span>
        </div>
      )}
    </div>
  );
}

export default OrderDetails;
