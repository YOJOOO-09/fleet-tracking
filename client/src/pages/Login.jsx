import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

 const handleSubmit = async (e) => {
  e.preventDefault();
  setError('');
  setLoading(true);

  const result = await login(email, password);

  if (result.success) {
    const role = result.user.role;

    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'driver') navigate('/driver', { replace: true });
    else navigate('/customer', { replace: true });
  } else {
    setError(result.message);
    setLoading(false);
  }
};

  // Quick login buttons for testing
  const quickLogin = async (role) => {
    setLoading(true);
    setError('');
    
    let credentials;
    if (role === 'admin') {
      credentials = { email: 'admin@fleet.com', password: 'admin123' };
    } else if (role === 'driver') {
      credentials = { email: 'john@driver.com', password: 'driver123' };
    } else {
      credentials = { email: 'customer@test.com', password: 'customer123' };
    }

   const result = await login(credentials.email, credentials.password);

if (result.success) {
  const role = result.user.role;

  if (role === 'admin') {
    navigate('/admin', { replace: true });
  } else if (role === 'driver') {
    navigate('/driver', { replace: true });
  } else {
    navigate('/customer', { replace: true });
  }
} else {
  setError(result.message);
  setLoading(false);
}
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <h1>🚚 Fleet Tracker</h1>
            <p>Sign in to your account</p>
          </div>

          {/* Info banner for demo */}
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            fontSize: '0.9rem',
            lineHeight: '1.5'
          }}>
            <strong>🎯 Quick Access Demo</strong>
            <br />
            Click <strong>"👨‍💼 Admin"</strong> below to access the full dashboard with Advanced Analytics!
          </div>

          {error && (
            <div className="error-alert">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="divider">
            <span>or</span>
          </div>

          <div className="quick-login">
            <p>Quick Login (Demo)</p>
            <div className="quick-login-buttons">
              <button 
                onClick={() => quickLogin('admin')} 
                className="btn-quick admin"
                disabled={loading}
              >
                👨‍💼 Admin
              </button>
              <button 
                onClick={() => quickLogin('driver')} 
                className="btn-quick driver"
                disabled={loading}
              >
                🚗 Driver
              </button>
              <button 
                onClick={() => quickLogin('customer')} 
                className="btn-quick customer"
                disabled={loading}
              >
                👤 Customer
              </button>
            </div>
          </div>

          <div className="login-footer">
            <p>
              Don't have an account? <Link to="/register">Sign up</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
