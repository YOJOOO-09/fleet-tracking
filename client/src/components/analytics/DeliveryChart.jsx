import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

/**
 * 📈 DELIVERY CHART
 * 
 * Line chart showing deliveries over time
 */

function DeliveryChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
        No delivery data available
      </div>
    );
  }
  
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis 
          dataKey="date" 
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
        <Line 
          type="monotone" 
          dataKey="completed" 
          stroke="#10b981" 
          strokeWidth={3}
          dot={{ fill: '#10b981', r: 4 }}
          activeDot={{ r: 6 }}
          name="Completed"
        />
        <Line 
          type="monotone" 
          dataKey="pending" 
          stroke="#f59e0b" 
          strokeWidth={3}
          dot={{ fill: '#f59e0b', r: 4 }}
          activeDot={{ r: 6 }}
          name="Pending"
        />
        <Line 
          type="monotone" 
          dataKey="cancelled" 
          stroke="#ef4444" 
          strokeWidth={3}
          dot={{ fill: '#ef4444', r: 4 }}
          activeDot={{ r: 6 }}
          name="Cancelled"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export default DeliveryChart;
