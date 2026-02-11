import React from 'react';
import './StatsCards.css';

/**
 * 📊 STATS CARDS
 * 
 * Display key metrics in card format
 */

function StatsCards({ analytics }) {
  if (!analytics) return null;
  
  const cards = [
    {
      title: 'Total Orders',
      value: analytics.totalOrders || 0,
      icon: '📦',
      color: '#667eea',
      change: '+12%',
      changeType: 'positive'
    },
    {
      title: 'Completed',
      value: analytics.completedOrders || 0,
      icon: '✅',
      color: '#10b981',
      change: '+8%',
      changeType: 'positive'
    },
    {
      title: 'Active Drivers',
      value: analytics.activeDrivers || 0,
      icon: '🚗',
      color: '#f59e0b',
      change: '+2',
      changeType: 'positive'
    },
    {
      title: 'Revenue',
      value: `$${(analytics.revenue || 0).toLocaleString()}`,
      icon: '💰',
      color: '#8b5cf6',
      change: '+15%',
      changeType: 'positive'
    },
    {
      title: 'Avg Delivery Time',
      value: `${analytics.avgDeliveryTime || 0} min`,
      icon: '⏱️',
      color: '#06b6d4',
      change: '-3 min',
      changeType: 'positive'
    },
    {
      title: 'Success Rate',
      value: `${analytics.successRate || 0}%`,
      icon: '🎯',
      color: '#ec4899',
      change: '+2%',
      changeType: 'positive'
    }
  ];
  
  return (
    <div className="stats-cards">
      {cards.map((card, index) => (
        <div key={index} className="stat-card" style={{ borderTop: `4px solid ${card.color}` }}>
          <div className="stat-icon" style={{ background: `${card.color}20` }}>
            <span>{card.icon}</span>
          </div>
          <div className="stat-content">
            <div className="stat-title">{card.title}</div>
            <div className="stat-value">{card.value}</div>
            <div className={`stat-change ${card.changeType}`}>
              {card.changeType === 'positive' ? '↗' : '↘'} {card.change}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default StatsCards;
