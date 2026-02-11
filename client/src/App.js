import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/Header';

import Login from './pages/Login';
import Register from './pages/Register';
import PublicHome from './pages/PublicHome';
import CustomerBooking from './pages/CustomerBooking';
import CustomerDashboard from './pages/CustomerDashboard';
import CustomerTracking from './pages/CustomerTracking';
import Analytics from './pages/Analytics';
import AdvancedAnalytics from './components/analytics/AdvancedAnalytics';

// Admin
import AdminDashboard from './components/admin/AdminDashboard';

// ✅ Driver
import DriverDashboard from './pages/DriverDashboard';

// ✅ Test Dashboard
import TestFeatures from './pages/TestFeatures';

// ✅ NEW FEATURES - Gamification
import Leaderboard from './components/gamification/Leaderboard';

// ✅ NEW FEATURES - AI Predictions
import DemandPrediction from './components/predictions/DemandPrediction';

// ✅ NEW FEATURES - Proof of Delivery
import ProofOfDelivery from './components/delivery/ProofOfDelivery';

// ✅ NEW FEATURES - Share Tracking
import ShareOrderLink from './components/sharing/ShareOrderLink';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <Header />

          <Routes>
            {/* ================= PUBLIC ROUTES ================= */}
            <Route path="/" element={<PublicHome />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/book" element={<CustomerBooking />} />
            <Route path="/track/:orderId" element={<CustomerTracking />} />
            <Route
              path="/customer"
              element={
                <ProtectedRoute requiredRole="customer">
                  <CustomerDashboard />
                </ProtectedRoute>
              }
            />

            {/* ================= ADMIN ROUTES ================= */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/analytics"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Analytics />
                </ProtectedRoute>
              }
            />

            <Route
              path="/advanced-analytics"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdvancedAnalytics />
                </ProtectedRoute>
              }
            />

            {/* ================= NEW FEATURES - GAMIFICATION ================= */}
            <Route
              path="/leaderboard"
              element={
                <ProtectedRoute requiredRole="driver">
                  <Leaderboard />
                </ProtectedRoute>
              }
            />

            {/* Admin can also view leaderboard */}
            <Route
              path="/admin/leaderboard"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Leaderboard />
                </ProtectedRoute>
              }
            />

            {/* ================= NEW FEATURES - AI PREDICTIONS ================= */}
            <Route
              path="/predictions"
              element={
                <ProtectedRoute requiredRole="admin">
                  <DemandPrediction />
                </ProtectedRoute>
              }
            />

            {/* ================= TEST DASHBOARD (ADMIN ONLY) ================= */}
            <Route
              path="/test-features"
              element={
                <ProtectedRoute requiredRole="admin">
                  <TestFeatures />
                </ProtectedRoute>
              }
            />

            {/* ================= DRIVER ROUTE ================= */}
            <Route
              path="/driver"
              element={
                <ProtectedRoute requiredRole="driver">
                  <DriverDashboard />
                </ProtectedRoute>
              }
            />

            {/* ================= 404 ================= */}
            <Route
              path="*"
              element={
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100vh',
                    flexDirection: 'column',
                    gap: '1rem',
                  }}
                >
                  <h1>404 - Page Not Found</h1>
                  <a href="/book" style={{ color: '#667eea' }}>
                    Go to Booking Page
                  </a>
                </div>
              }
            />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
