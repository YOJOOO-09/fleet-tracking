import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPublicBooking } from '../services/api';
import './CustomerBooking.css';

function CustomerBooking() {
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    pickup_address: '',
    delivery_address: '',
    weight_kg: '5',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const canSubmit = useMemo(() => {
    return (
      form.customer_name.trim() &&
      form.customer_phone.trim() &&
      form.pickup_address.trim() &&
      form.delivery_address.trim()
    );
  }, [form]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await createPublicBooking({
        ...form,
        weight_kg: parseFloat(form.weight_kg || '1'),
      });
      setResult(response.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="booking-page">
      <div className="booking-shell">
        <section className="booking-intro">
          <h1>Book a Fleet Delivery</h1>
          <p>Create a live order in under a minute and get an instant tracking link.</p>
        </section>

        {!result ? (
          <form className="booking-form" onSubmit={onSubmit}>
            <label>
              Full Name
              <input
                type="text"
                name="customer_name"
                value={form.customer_name}
                onChange={onChange}
                placeholder="Priyanshu Birla"
                required
              />
            </label>

            <label>
              Phone Number
              <input
                type="tel"
                name="customer_phone"
                value={form.customer_phone}
                onChange={onChange}
                placeholder="+91 98XXXXXX12"
                required
              />
            </label>

            <label>
              Email (optional)
              <input
                type="email"
                name="customer_email"
                value={form.customer_email}
                onChange={onChange}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Pickup Address
              <textarea
                name="pickup_address"
                value={form.pickup_address}
                onChange={onChange}
                placeholder="Building/Street/Area"
                required
              />
            </label>

            <label>
              Delivery Address
              <textarea
                name="delivery_address"
                value={form.delivery_address}
                onChange={onChange}
                placeholder="Building/Street/Area"
                required
              />
            </label>

            <label>
              Package Weight (kg)
              <input
                type="number"
                name="weight_kg"
                min="0.1"
                step="0.1"
                value={form.weight_kg}
                onChange={onChange}
              />
            </label>

            {error && <p className="booking-error">{error}</p>}

            <button type="submit" disabled={!canSubmit || submitting}>
              {submitting ? 'Creating Order...' : 'Book Fleet Now'}
            </button>
          </form>
        ) : (
          <section className="booking-success">
            <h2>Booking Confirmed</h2>
            <p>Your order is now live in the system.</p>
            <div className="booking-metrics">
              <div>
                <span>Order Number</span>
                <strong>{result.order_number}</strong>
              </div>
              <div>
                <span>Estimated Price</span>
                <strong>Rs. {result.price}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{result.status}</strong>
              </div>
            </div>

            <div className="booking-actions">
              <Link to={`/track/${result.id}`} className="primary-link">
                Track This Order
              </Link>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setResult(null);
                  setForm({
                    customer_name: '',
                    customer_email: '',
                    customer_phone: '',
                    pickup_address: '',
                    delivery_address: '',
                    weight_kg: '5',
                  });
                }}
              >
                Create Another Booking
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default CustomerBooking;
