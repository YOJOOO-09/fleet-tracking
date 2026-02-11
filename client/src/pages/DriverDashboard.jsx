import React, { useEffect, useState } from 'react';
import api from '../services/api';
import LiveMap from '../components/map/LiveMap';

const DriverDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🧪 TEMP DUMMY DRIVER DATA (for map testing)
  const dummyDrivers = [
    {
      driverId: 1,
      lat: 12.9716,
      lng: 77.5946,
      speed: 42,
      heading: 90,
      timestamp: Date.now(),
    },
    {
      driverId: 2,
      lat: 12.9352,
      lng: 77.6245,
      speed: 35,
      heading: 180,
      timestamp: Date.now(),
    },
  ];

  useEffect(() => {
    fetchAssignedOrders();
  }, []);

  const fetchAssignedOrders = async () => {
    try {
      const res = await api.get('/orders?assigned=true');
      setOrders(res.data?.data || []);
    } catch (error) {
      console.error('❌ Failed to load driver orders', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      fetchAssignedOrders();
    } catch (error) {
      alert('❌ Failed to update order status');
    }
  };

  if (loading) {
    return <h2 style={{ padding: '2rem' }}>Loading driver dashboard...</h2>;
  }

  return (
    <div style={{ padding: '1.5rem' }}>
      <h1>🚚 Driver Dashboard</h1>

      {/* 🗺️ LIVE MAP */}
      <div
        style={{
          height: '400px',
          width: '100%',
          margin: '1.5rem 0',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #ddd',
        }}
      >
        <LiveMap drivers={dummyDrivers} />
      </div>

      {/* 📦 ORDERS SECTION */}
      <h2>📦 Assigned Orders</h2>

      {orders.length === 0 ? (
        <p>No orders assigned yet.</p>
      ) : (
        orders.map((order) => (
          <div
            key={order.id}
            style={{
              border: '1px solid #ddd',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '1rem',
            }}
          >
            <h3>Order #{order.order_number}</h3>

            <p>
              <strong>Pickup:</strong> {order.pickup_address}
            </p>
            <p>
              <strong>Delivery:</strong> {order.delivery_address}
            </p>
            <p>
              <strong>Status:</strong> {order.status}
            </p>

            <div style={{ display: 'flex', gap: '1rem' }}>
              {order.status === 'assigned' && (
                <button onClick={() => updateStatus(order.id, 'picked_up')}>
                  📦 Picked Up
                </button>
              )}

              {order.status === 'picked_up' && (
                <button onClick={() => updateStatus(order.id, 'delivered')}>
                  ✅ Delivered
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default DriverDashboard;