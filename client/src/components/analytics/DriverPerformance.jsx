import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './DriverPerformance.css';

/**
 * 🏆 DRIVER PERFORMANCE
 * 
 * Bar chart showing driver delivery counts
 */

function DriverPerformance({ drivers }) {
  if (!drivers || drivers.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
        No driver data available
      </div>
    );
  }
  
  return (
    <div className="driver-performance">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={drivers}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="name" 
            stroke="#666"
            style={{ fontSize: '0.85rem' }}
          />
          <YAxis 
            stroke="#666"
            style={{ fontSize: '0.85rem' }}
          />
          <Tooltip 
            contentStyle={{ 
              background: 'white', 
              border: '1px solid #ddd',
              borderRadius: '8px',
              padding: '10px'
            }}
          />
          <Legend />
          <Bar 
            dataKey="deliveries" 
            fill="#667eea" 
            radius={[8, 8, 0, 0]}
            name="Total Deliveries"
          />
        </BarChart>
      </ResponsiveContainer>
      
      {/* Top Performers */}
      <div className="top-performers">
        <h3>🏆 Top Performers</h3>
        {drivers.slice(0, 3).map((driver, index) => (
          <div key={index} className="performer-item">
            <div className="performer-rank">{index + 1}</div>
            <div className="performer-info">
              <div className="performer-name">{driver.name}</div>
              <div className="performer-stats">
                {driver.deliveries} deliveries • {driver.rating}⭐
              </div>
            </div>
            <div className="performer-badge">
              {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DriverPerformance;
