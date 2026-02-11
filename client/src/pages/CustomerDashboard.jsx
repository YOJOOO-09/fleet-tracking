import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './CustomerDashboard.css';

function CustomerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await getOrders();
        setOrders(response.data?.data || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load your orders');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  return (
    <div className="customer-dashboard">
      <div className="customer-shell">
        <header className="customer-header">
          <div>
            <h1>Welcome, {user?.name || 'Customer'}</h1>
            <p>Manage and track all your deliveries in one place.</p>
          </div>
          <Link to="/book" className="new-booking-link">
            + New Booking
          </Link>
        </header>

        {loading ? <p className="state-msg">Loading your orders...</p> : null}
        {error ? <p className="state-msg error">{error}</p> : null}

        {!loading && !error && orders.length === 0 ? (
          <div className="empty-card">
            <h2>No orders yet</h2>
            <p>Create your first booking to start tracking deliveries live.</p>
            <Link to="/book" className="new-booking-link">
              Book Fleet
            </Link>
          </div>
        ) : null}

        {!loading && !error && orders.length > 0 ? (
          <div className="orders-list">
            {orders.map((order) => (
              <article key={order.id} className="order-card">
                <div>
                  <p className="order-number">{order.order_number}</p>
                  <p className="order-meta">Status: {order.status}</p>
                  <p className="order-meta">Pickup: {order.pickup_address}</p>
                  <p className="order-meta">Delivery: {order.delivery_address}</p>
                </div>
                <Link to={`/track/${order.id}`} className="track-link">
                  Track Live
                </Link>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default CustomerDashboard;
