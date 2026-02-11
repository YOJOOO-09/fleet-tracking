import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Header.css';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return '#667eea';
      case 'driver': return '#48bb78';
      case 'customer': return '#ed8936';
      default: return '#999';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return '👨‍💼';
      case 'driver': return '🚗';
      case 'customer': return '👤';
      default: return '👤';
    }
  };

  return (
    <header className="app-header">
      <div className="header-content">
        <div className="header-logo">
          <Link to={user ? '/admin' : '/'}>
            🚚 <span>Fleet Tracker</span>
          </Link>
        </div>

        <nav className="header-nav">
          {!user && (
            <>
              <Link to="/" className="nav-link">
                Home
              </Link>
              <Link to="/book" className="nav-link">
                Book Fleet
              </Link>
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <Link to="/admin" className="nav-link">
                📍 Live Map
              </Link>
              <Link to="/analytics" className="nav-link">
                📊 Analytics
              </Link>
            </>
          )}

          {user?.role === 'driver' && (
            <Link to="/driver" className="nav-link">
              🚚 Driver Console
            </Link>
          )}

          {user?.role === 'customer' && (
            <>
              <Link to="/customer" className="nav-link">
                📦 My Orders
              </Link>
              <Link to="/book" className="nav-link">
                ➕ Book
              </Link>
            </>
          )}
        </nav>

        {!user ? (
          <div className="public-auth-actions">
            <Link to="/login" className="auth-link login-link">
              Login
            </Link>
            <Link to="/register" className="auth-link register-link">
              Register
            </Link>
          </div>
        ) : (
        <div className="header-user">
          <div 
            className="user-info" 
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <span className="user-icon">{getRoleIcon(user.role)}</span>
            <div className="user-details">
              <span className="user-name">{user.name}</span>
              <span 
                className="user-role" 
                style={{ color: getRoleColor(user.role) }}
              >
                {user.role}
              </span>
            </div>
            <span className="dropdown-arrow">{showDropdown ? '▲' : '▼'}</span>
          </div>

          {showDropdown && (
            <div className="user-dropdown">
              <div className="dropdown-header">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </div>
              <div className="dropdown-divider"></div>
              <button onClick={handleLogout} className="dropdown-item logout">
                🚪 Logout
              </button>
            </div>
          )}
        </div>
        )}
      </div>
    </header>
  );
};

export default Header;
