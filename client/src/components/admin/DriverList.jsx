import React from 'react';
import './DriverList.css';

/**
 * 📋 DRIVER LIST COMPONENT - Sidebar List of Drivers
 * 
 * What this component does:
 * - Shows a list of all drivers
 * - Displays driver status (active/offline)
 * - Shows last known speed and location
 * - Click driver → select and highlight on map
 * 
 * @param {Array} drivers - Array of driver objects
 * @param {Object} selectedDriver - Currently selected driver
 * @param {Function} onDriverClick - Callback when driver is clicked
 */

function DriverList({ drivers = [], selectedDriver, onDriverClick }) {
  /**
   * Format timestamp to time ago
   * 
   * Examples:
   * - 30 seconds ago
   * - 2 minutes ago
   * - 1 hour ago
   */
  const getTimeAgo = (timestamp) => {
    if (!timestamp) return 'Never';
    
    const now = Date.now();
    const diff = now - timestamp;
    
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (minutes < 60) return `${minutes}m ago`;
    return `${hours}h ago`;
  };
  
  /**
   * Determine if driver is active (updated in last 5 minutes)
   */
  const isDriverActive = (timestamp) => {
    if (!timestamp) return false;
    const diff = Date.now() - timestamp;
    return diff < 5 * 60 * 1000; // 5 minutes
  };
  
  /**
   * Get status badge color
   */
  const getStatusColor = (driver) => {
    if (!driver.lat || !driver.lng) return 'offline';
    if (isDriverActive(driver.timestamp)) return 'active';
    return 'inactive';
  };
  
  /**
   * Format speed
   */
  const formatSpeed = (speed) => {
    if (!speed) return '0 km/h';
    return `${Math.round(speed)} km/h`;
  };
  
  if (drivers.length === 0) {
    return (
      <div className="driver-list empty">
        <div className="empty-state">
          <span className="empty-icon">🚗</span>
          <p>No drivers available</p>
          <span className="empty-hint">Drivers will appear here when they come online</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className="driver-list">
      <h2 className="list-title">
        <span>Active Drivers</span>
        <span className="driver-count">{drivers.length}</span>
      </h2>
      
      <div className="drivers-container">
        {drivers.map((driver) => {
          const status = getStatusColor(driver);
          const isSelected = selectedDriver && selectedDriver.id === driver.id;
          
          return (
            <div
              key={driver.id}
              className={`driver-card ${isSelected ? 'selected' : ''} ${status}`}
              onClick={() => onDriverClick(driver)}
            >
              {/* Driver Icon */}
              <div className="driver-icon">
                <span className="icon-emoji">🚗</span>
                <span className={`status-indicator ${status}`}></span>
              </div>
              
              {/* Driver Info */}
              <div className="driver-info">
                <div className="driver-header">
                  <h3 className="driver-name">
                    {driver.name || `Driver #${driver.id}`}
                  </h3>
                  <span className={`status-badge ${status}`}>
                    {status === 'active' && '🟢 Active'}
                    {status === 'inactive' && '🟡 Inactive'}
                    {status === 'offline' && '⚫ Offline'}
                  </span>
                </div>
                
                <div className="driver-details">
                  {driver.vehicle_number && (
                    <p className="detail-item">
                      <span className="detail-icon">🚚</span>
                      {driver.vehicle_number}
                    </p>
                  )}
                  
                  {driver.lat && driver.lng ? (
                    <>
                      <p className="detail-item">
                        <span className="detail-icon">⚡</span>
                        {formatSpeed(driver.speed)}
                      </p>
                      <p className="detail-item">
                        <span className="detail-icon">🕐</span>
                        {getTimeAgo(driver.timestamp)}
                      </p>
                    </>
                  ) : (
                    <p className="detail-item offline-text">
                      No location data
                    </p>
                  )}
                </div>
              </div>
              
              {/* Chevron icon */}
              <div className="driver-chevron">
                <span>›</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DriverList;

/**
 * 💡 HOW THIS COMPONENT WORKS:
 * 
 * 1. Receives drivers array from parent (AdminDashboard)
 * 2. For each driver, creates a card showing:
 *    - Driver name/ID
 *    - Status (active/inactive/offline)
 *    - Vehicle number
 *    - Current speed
 *    - Last update time
 * 
 * 3. Status determination:
 *    - Active (green): Updated within last 5 minutes
 *    - Inactive (yellow): Has location but not updated recently
 *    - Offline (gray): No location data
 * 
 * 4. Click handling:
 *    - User clicks card
 *    - onDriverClick(driver) called
 *    - Parent (AdminDashboard) updates selectedDriver
 *    - This component re-renders
 *    - Selected card gets 'selected' class (highlighted)
 * 
 * 5. Real-time updates:
 *    - When driver moves, parent updates drivers array
 *    - React re-renders this component
 *    - Card shows new speed and timestamp
 *    - Status may change based on activity
 * 
 * Simple but effective! ✨
 */
