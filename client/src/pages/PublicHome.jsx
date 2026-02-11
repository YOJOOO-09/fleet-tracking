import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getOrderByNumber } from '../services/api';
import './PublicHome.css';

function PublicHome() {
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const trackOrder = async (event) => {
    event.preventDefault();
    if (!orderNumber.trim()) return;

    setError('');
    setLoading(true);
    try {
      const response = await getOrderByNumber(orderNumber.trim());
      navigate(`/track/${response.data.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Order number not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="public-home">
      <section className="hero">
        <h1>Mini Porter Fleet Platform</h1>
        <p>Book, dispatch, track, and deliver from one connected system.</p>
        <div className="hero-actions">
          <Link to="/book" className="hero-primary">Book a Fleet</Link>
          <Link to="/login" className="hero-secondary">Ops Login</Link>
        </div>
      </section>

      <section className="track-card">
        <h2>Track Existing Order</h2>
        <form onSubmit={trackOrder}>
          <input
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="Enter Order Number (e.g. ORD1770832531479)"
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Tracking...' : 'Track Order'}
          </button>
        </form>
        {error ? <p className="track-error">{error}</p> : null}
      </section>

      <section className="flow-grid">
        <article>
          <h3>1. Customer Booking</h3>
          <p>Customers create delivery requests from the booking page.</p>
        </article>
        <article>
          <h3>2. Auto Dispatch</h3>
          <p>Backend automatically assigns available driver and vehicle.</p>
        </article>
        <article>
          <h3>3. Live Tracking</h3>
          <p>Both customer and admin see order progress in real time.</p>
        </article>
      </section>
    </div>
  );
}

export default PublicHome;
