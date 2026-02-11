import React, { useEffect, useState } from 'react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import DeliveryChart from '../components/analytics/DeliveryChart';
import DriverPerformance from '../components/analytics/DriverPerformance';
import StatsCards from '../components/analytics/StatsCards';
import { getAnalytics } from '../services/api';
import './Analytics.css';

/**
 * 📊 ANALYTICS DASHBOARD
 * 
 * Shows business metrics and performance data:
 * - Total deliveries (completed, pending, cancelled)
 * - Revenue statistics
 * - Deliveries over time chart
 * - Driver performance rankings
 * - Average delivery time
 * - Success rate
 */

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState('7days'); // 7days, 30days, 90days
  
  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);
  
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      console.log('📊 Fetching analytics...');
      
      const response = await getAnalytics(dateRange);
      console.log('✅ Analytics loaded:', response.data);
      
      setAnalytics(response.data.data);
      setLoading(false);
    } catch (err) {
      console.error('❌ Error loading analytics:', err);
      setError(err.message);
      setLoading(false);
    }
  };
  
  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner"></div>
        <p>Loading analytics...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="analytics-error">
        <h2>❌ Error</h2>
        <p>{error}</p>
        <button onClick={fetchAnalytics}>Retry</button>
      </div>
    );
  }
  
  return (
    <div className="analytics-page">
      {/* Header */}
      <header className="analytics-header">
        <div className="header-content">
          <h1>📊 Analytics Dashboard</h1>
          <p className="subtitle">Business insights and performance metrics</p>
        </div>
        
        {/* Date Range Selector */}
        <div className="date-range-selector">
          <button
            className={dateRange === '7days' ? 'active' : ''}
            onClick={() => setDateRange('7days')}
          >
            Last 7 Days
          </button>
          <button
            className={dateRange === '30days' ? 'active' : ''}
            onClick={() => setDateRange('30days')}
          >
            Last 30 Days
          </button>
          <button
            className={dateRange === '90days' ? 'active' : ''}
            onClick={() => setDateRange('90days')}
          >
            Last 90 Days
          </button>
        </div>
      </header>
      
      {/* Stats Cards */}
      <StatsCards analytics={analytics} />
      
      {/* Charts Section */}
      <div className="charts-section">
        {/* Deliveries Over Time */}
        <div className="chart-card">
          <h2>📈 Deliveries Over Time</h2>
          <DeliveryChart data={analytics.deliveriesOverTime} />
        </div>
        
        {/* Driver Performance */}
        <div className="chart-card">
          <h2>🏆 Driver Performance</h2>
          <DriverPerformance drivers={analytics.driverStats} />
        </div>
      </div>
      
      {/* Recent Activity */}
      <div className="recent-activity">
        <h2>📋 Recent Orders</h2>
        <table className="activity-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Driver</th>
              <th>Status</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {analytics.recentOrders.map(order => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>{order.customer_id}</td>
                <td>{order.driver_name || 'Unassigned'}</td>
                <td>
                  <span className={`status-badge ${order.status}`}>
                    {order.status}
                  </span>
                </td>
                <td>{format(new Date(order.created_at), 'MMM dd, HH:mm')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Analytics;
