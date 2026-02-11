import React, { useState } from 'react';
import './OrdersTable.css';

/**
 * 📦 ORDERS TABLE COMPONENT - Displays and Manages Orders
 * 
 * What this component does:
 * - Shows all orders in a table
 * - Filter by status (pending, assigned, delivered, etc.)
 * - Click order to see on map
 * - Assign driver to order
 * - Update order status
 * 
 * @param {Array} orders - Array of order objects
 * @param {Array} drivers - Array of available drivers
 * @param {Function} onOrderSelect - Callback when order is selected
 * @param {Function} onAssignDriver - Callback to assign driver
 * @param {Function} onUpdateStatus - Callback to update status
 */

function OrdersTable({ 
  orders = [], 
  drivers = [],
  onOrderSelect = () => {},
  onAssignDriver = () => {},
  onUpdateStatus = () => {}
}) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  
  /**
   * STATUS COLORS AND ICONS
   */
  const statusConfig = {
    pending: { color: '#f59e0b', icon: '⏳', label: 'Pending' },
    assigned: { color: '#3b82f6', icon: '📋', label: 'Assigned' },
    picked_up: { color: '#8b5cf6', icon: '📦', label: 'Picked Up' },
    in_transit: { color: '#06b6d4', icon: '🚚', label: 'In Transit' },
    delivered: { color: '#10b981', icon: '✅', label: 'Delivered' },
    cancelled: { color: '#ef4444', icon: '❌', label: 'Cancelled' },
  };
  
  /**
   * Filter orders by status
   */
  const filteredOrders = filterStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status === filterStatus);
  
  /**
   * Format date/time
   */
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  /**
   * Format distance
   */
  const formatDistance = (distance) => {
    if (!distance) return 'N/A';
    return `${parseFloat(distance).toFixed(1)} km`;
  };
  
  /**
   * Handle order click
   */
  const handleOrderClick = (order) => {
    setSelectedOrder(order);
    onOrderSelect(order);
  };
  
  /**
   * Handle assign driver button
   */
  const handleAssignClick = (order, e) => {
    e.stopPropagation(); // Don't trigger row click
    setSelectedOrder(order);
    setShowAssignModal(true);
  };
  
  /**
   * Handle status update
   */
  const handleStatusUpdate = (order, newStatus, e) => {
    e.stopPropagation();
    onUpdateStatus(order.id, newStatus);
  };
  
  /**
   * Get next available status
   */
  const getNextStatus = (currentStatus) => {
    const statusFlow = {
      pending: 'assigned',
      assigned: 'picked_up',
      picked_up: 'in_transit',
      in_transit: 'delivered',
    };
    return statusFlow[currentStatus] || null;
  };
  
  if (orders.length === 0) {
    return (
      <div className="orders-table empty">
        <div className="empty-state">
          <span className="empty-icon">📦</span>
          <p>No orders yet</p>
          <span className="empty-hint">Orders will appear here when created</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className="orders-table">
      {/* Header with filters */}
      <div className="orders-header">
        <h2>
          <span>📦 Orders</span>
          <span className="order-count">{filteredOrders.length}</span>
        </h2>
        
        <div className="status-filters">
          <button 
            className={`filter-btn ${filterStatus === 'all' ? 'active' : ''}`}
            onClick={() => setFilterStatus('all')}
          >
            All ({orders.length})
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'pending' ? 'active' : ''}`}
            onClick={() => setFilterStatus('pending')}
          >
            ⏳ Pending
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'assigned' ? 'active' : ''}`}
            onClick={() => setFilterStatus('assigned')}
          >
            📋 Assigned
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'in_transit' ? 'active' : ''}`}
            onClick={() => setFilterStatus('in_transit')}
          >
            🚚 In Transit
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'delivered' ? 'active' : ''}`}
            onClick={() => setFilterStatus('delivered')}
          >
            ✅ Delivered
          </button>
        </div>
      </div>
      
      {/* Orders Table */}
      <div className="table-container">
        <table className="orders-table-grid">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Status</th>
              <th>Customer</th>
              <th>Driver</th>
              <th>Route</th>
              <th>Distance</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order) => {
              const config = statusConfig[order.status] || statusConfig.pending;
              const nextStatus = getNextStatus(order.status);
              const isSelected = selectedOrder?.id === order.id;
              
              return (
                <tr 
                  key={order.id}
                  className={`order-row ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleOrderClick(order)}
                >
                  {/* Order Number */}
                  <td className="order-number">
                    <span className="order-id">#{order.order_number || order.id}</span>
                  </td>
                  
                  {/* Status */}
                  <td>
                    <span 
                      className="status-badge"
                      style={{ 
                        backgroundColor: `${config.color}20`,
                        color: config.color,
                        border: `1px solid ${config.color}`
                      }}
                    >
                      {config.icon} {config.label}
                    </span>
                  </td>
                  
                  {/* Customer */}
                  <td className="customer-cell">
                    <span className="customer-name">
                      {order.customer_name || 'Customer'}
                    </span>
                  </td>
                  
                  {/* Driver */}
                  <td className="driver-cell">
                    {order.driver_name ? (
                      <div className="driver-info-compact">
                        <span className="driver-icon">🚗</span>
                        <span>{order.driver_name}</span>
                      </div>
                    ) : (
                      <button 
                        className="assign-btn"
                        onClick={(e) => handleAssignClick(order, e)}
                      >
                        + Assign
                      </button>
                    )}
                  </td>
                  
                  {/* Route */}
                  <td className="route-cell">
                    <div className="route-info">
                      <div className="route-point">
                        <span className="route-icon pickup">📍</span>
                        <span className="route-text">{order.pickup_address?.substring(0, 20)}...</span>
                      </div>
                      <div className="route-arrow">→</div>
                      <div className="route-point">
                        <span className="route-icon delivery">🎯</span>
                        <span className="route-text">{order.delivery_address?.substring(0, 20)}...</span>
                      </div>
                    </div>
                  </td>
                  
                  {/* Distance */}
                  <td className="distance-cell">
                    {formatDistance(order.distance_km)}
                  </td>
                  
                  {/* Created */}
                  <td className="date-cell">
                    {formatDateTime(order.created_at)}
                  </td>
                  
                  {/* Actions */}
                  <td className="actions-cell">
                    <div className="action-buttons">
                      {nextStatus && (
                        <button
                          className="status-update-btn"
                          onClick={(e) => handleStatusUpdate(order, nextStatus, e)}
                          title={`Mark as ${statusConfig[nextStatus]?.label}`}
                        >
                          {statusConfig[nextStatus]?.icon}
                        </button>
                      )}
                      <button
                        className="view-btn"
                        onClick={(e) => { e.stopPropagation(); handleOrderClick(order); }}
                        title="View on map"
                      >
                        🗺️
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* Assign Driver Modal */}
      {showAssignModal && selectedOrder && (
        <AssignDriverModal
          order={selectedOrder}
          drivers={drivers.filter(d => d.vehicle_status === 'available')}
          onAssign={(driverId, vehicleId) => {
            onAssignDriver(selectedOrder.id, driverId, vehicleId);
            setShowAssignModal(false);
          }}
          onClose={() => setShowAssignModal(false)}
        />
      )}
    </div>
  );
}

/**
 * 🎯 ASSIGN DRIVER MODAL - Popup to assign driver to order
 */
function AssignDriverModal({ order, drivers, onAssign, onClose }) {
  const [selectedDriver, setSelectedDriver] = useState(null);
  
  const handleAssign = () => {
    if (selectedDriver) {
      onAssign(selectedDriver.id, selectedDriver.vehicle_id);
    }
  };
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🚗 Assign Driver to Order</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          <div className="order-summary">
            <p><strong>Order:</strong> #{order.order_number || order.id}</p>
            <p><strong>Route:</strong> {order.pickup_address} → {order.delivery_address}</p>
            <p><strong>Distance:</strong> {order.distance_km} km</p>
          </div>
          
          <h4>Available Drivers ({drivers.length})</h4>
          
          {drivers.length === 0 ? (
            <p className="no-drivers">No drivers available at the moment</p>
          ) : (
            <div className="drivers-list-modal">
              {drivers.map((driver) => (
                <div
                  key={driver.id}
                  className={`driver-card-modal ${selectedDriver?.id === driver.id ? 'selected' : ''}`}
                  onClick={() => setSelectedDriver(driver)}
                >
                  <div className="driver-icon-modal">🚗</div>
                  <div className="driver-details-modal">
                    <p className="driver-name-modal">{driver.name}</p>
                    <p className="driver-vehicle-modal">
                      {driver.vehicle_type} - {driver.vehicle_number}
                    </p>
                  </div>
                  {selectedDriver?.id === driver.id && (
                    <span className="selected-check">✓</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleAssign}
            disabled={!selectedDriver}
          >
            Assign Driver
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrdersTable;

/**
 * 💡 HOW THIS COMPONENT WORKS:
 * 
 * 1. DISPLAY ORDERS:
 *    - Receives orders array from parent
 *    - Shows in a table with all details
 *    - Color-coded status badges
 * 
 * 2. FILTERING:
 *    - Filter buttons at top
 *    - Click "Pending" → only shows pending orders
 *    - "All" shows everything
 * 
 * 3. ASSIGN DRIVER:
 *    - Click "+ Assign" button
 *    - Modal opens with available drivers
 *    - Select driver → onAssignDriver callback
 *    - Parent handles API call
 * 
 * 4. UPDATE STATUS:
 *    - Each order has status button (emoji)
 *    - Click to move to next status
 *    - pending → assigned → picked_up → in_transit → delivered
 * 
 * 5. VIEW ON MAP:
 *    - Click order row or 🗺️ button
 *    - onOrderSelect callback
 *    - Parent shows pickup/delivery on map
 * 
 * Real-time updates work automatically!
 * When backend updates order, parent re-renders this component.
 */
