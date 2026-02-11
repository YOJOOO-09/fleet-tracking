import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './DemandPrediction.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const DemandPrediction = () => {
  const [predictions, setPredictions] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  
  useEffect(() => {
    fetchPredictions();
    fetchInsights();
  }, [selectedDate]);
  
  const fetchPredictions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/api/predictions/predict/demand?date=${selectedDate}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      console.log('📊 API Response:', response.data);
      
      if (response.data.success) {
        const predictions = response.data.predictions || [];
        console.log('✅ Predictions loaded:', predictions.length, 'hours');
        setPredictions(predictions);
      }
    } catch (error) {
      console.error('❌ Error fetching predictions:', error);
      console.error('Error details:', error.response?.data);
    } finally {
      setLoading(false);
    }
  };
  
  const fetchInsights = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/api/predictions/insights/demand`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setInsights(response.data.insights);
      }
    } catch (error) {
      console.error('Error fetching insights:', error);
    }
  };
  
  const formatHour = (hour) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}${period}`;
  };
  
  const getConfidenceColor = (confidence) => {
    if (confidence >= 80) return '#10b981';
    if (confidence >= 60) return '#f59e0b';
    return '#ef4444';
  };
  
  const peakHours = predictions.filter(p => p.isPeakHour);
  const totalPredictedOrders = predictions.reduce((sum, p) => sum + (p.predictedOrders || 0), 0);
  const peakHour = predictions.length > 0 
    ? predictions.reduce((max, p) => 
        (p.predictedOrders || 0) > (max.predictedOrders || 0) ? p : max, predictions[0])
    : null;
  const avgConfidence = predictions.length > 0 
    ? Math.round(predictions.reduce((sum, p) => sum + (p.confidence || 0), 0) / predictions.length)
    : 0;
  
  const chartData = predictions.map(p => ({
    hour: formatHour(p.hour),
    orders: p.predictedOrders,
    drivers: p.recommendedDrivers,
    confidence: p.confidence
  }));
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const insightsChartData = insights?.dayOfWeekPattern?.map(d => ({
    day: dayNames[d.day],
    orders: d.avg_orders
  })) || [];
  
  return (
    <div className="prediction-container">
      <div className="prediction-header">
        <div>
          <h2>🧠 AI Demand Prediction</h2>
          <p>Machine learning-powered order volume forecasting</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="date-picker"
        />
      </div>
      
      {loading ? (
        <div className="loading">Analyzing historical data...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📦</div>
              <div className="stat-content">
                <div className="stat-label">Total Predicted Orders</div>
                <div className="stat-value">{totalPredictedOrders}</div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">📈</div>
              <div className="stat-content">
                <div className="stat-label">Peak Hour</div>
                <div className="stat-value">
                  {peakHour ? formatHour(peakHour.hour) : '-'}
                </div>
                <div className="stat-subtitle">
                  {peakHour ? `${peakHour.predictedOrders} orders` : ''}
                </div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">⚡</div>
              <div className="stat-content">
                <div className="stat-label">Peak Hours</div>
                <div className="stat-value">{peakHours.length}</div>
                <div className="stat-subtitle">High demand periods</div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">🎯</div>
              <div className="stat-content">
                <div className="stat-label">Avg Confidence</div>
                <div className="stat-value">{avgConfidence}%</div>
                <div className="stat-subtitle">
                  <span style={{ color: getConfidenceColor(avgConfidence) }}>
                    ●
                  </span> {avgConfidence >= 80 ? 'High' : avgConfidence >= 60 ? 'Medium' : 'Low'}
                </div>
              </div>
            </div>
          </div>
          
          <div className="chart-section">
            <h3>📊 Hourly Demand Forecast</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="orders" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  name="Predicted Orders"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="drivers" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Recommended Drivers"
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          
          <div className="chart-section">
            <h3>🚗 Driver Allocation Recommendations</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="drivers" fill="#10b981" name="Drivers Needed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          {insights && (
            <div className="insights-section">
              <h3>💡 Business Insights</h3>
              
              <div className="insights-grid">
                <div className="insight-card">
                  <h4>📅 Day of Week Pattern</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={insightsChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" angle={-45} textAnchor="end" height={80} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#6366f1" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="insight-card">
                  <h4>⏰ Best Time to Work</h4>
                  <div className="recommendation-box">
                    <div className="rec-icon">🌟</div>
                    <div className="rec-text">
                      <strong>{insights.recommendations?.bestTimeToWork}</strong>
                      <p>Highest order volume period</p>
                    </div>
                  </div>
                  
                  <h4 style={{ marginTop: '20px' }}>🔥 Peak Hours</h4>
                  <div className="peak-hours-list">
                    {insights.peakHours?.map(hour => (
                      <span key={hour} className="peak-hour-badge">
                        {formatHour(hour)}
                      </span>
                    ))}
                  </div>
                  
                  <h4 style={{ marginTop: '20px' }}>😴 Slow Hours</h4>
                  <div className="slow-hours-list">
                    {insights.slowHours?.map(hour => (
                      <span key={hour} className="slow-hour-badge">
                        {formatHour(hour)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div className="prediction-table-section">
            <h3>📋 Detailed Hourly Breakdown</h3>
            <div className="table-wrapper">
              <table className="prediction-table">
                <thead>
                  <tr>
                    <th>Hour</th>
                    <th>Predicted Orders</th>
                    <th>Recommended Drivers</th>
                    <th>Confidence</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {predictions.map(p => (
                    <tr key={p.hour} className={p.isPeakHour ? 'peak-row' : ''}>
                      <td>{formatHour(p.hour)}</td>
                      <td className="orders-cell">{p.predictedOrders}</td>
                      <td>{p.recommendedDrivers}</td>
                      <td>
                        <div className="confidence-bar">
                          <div 
                            className="confidence-fill"
                            style={{ 
                              width: `${p.confidence}%`,
                              background: getConfidenceColor(p.confidence)
                            }}
                          />
                          <span>{p.confidence}%</span>
                        </div>
                      </td>
                      <td>
                        {p.isPeakHour && (
                          <span className="peak-badge">🔥 Peak</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DemandPrediction;
