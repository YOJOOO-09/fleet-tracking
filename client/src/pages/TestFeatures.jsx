import React, { useState } from 'react';
import './TestFeatures.css';
import Leaderboard from '../components/gamification/Leaderboard';
import DemandPrediction from '../components/predictions/DemandPrediction';
import ProofOfDelivery from '../components/delivery/ProofOfDelivery';
import ShareOrderLink from '../components/sharing/ShareOrderLink';

const TestFeatures = () => {
  const [activeFeature, setActiveFeature] = useState('overview');
  const [testOrderId, setTestOrderId] = useState('1');
  
  const features = [
    {
      id: 'gamification',
      name: '🏆 Gamification',
      icon: '🏆',
      description: 'Leaderboards, badges, and achievements',
      component: <Leaderboard />
    },
    {
      id: 'predictions',
      name: '🧠 AI Predictions',
      icon: '🧠',
      description: 'ML-powered demand forecasting',
      component: <DemandPrediction />
    },
    {
      id: 'pod',
      name: '📸 Proof of Delivery',
      icon: '📸',
      description: 'Camera + signature capture',
      component: (
        <ProofOfDelivery 
          orderId={testOrderId}
          onSubmit={(data) => {
            console.log('POD Submitted:', data);
            alert('✅ Proof of delivery submitted successfully!');
          }}
        />
      )
    },
    {
      id: 'sharing',
      name: '🔗 Share Tracking',
      icon: '🔗',
      description: 'QR codes & shareable links',
      component: <ShareOrderLink orderId={testOrderId} />
    },
    {
      id: 'pwa',
      name: '🔔 PWA & Notifications',
      icon: '🔔',
      description: 'Test push notifications',
      component: (
        <div className="pwa-test-container">
          <h3>📱 PWA Features</h3>
          
          <div className="test-section">
            <h4>1. Install as App</h4>
            <p>Look for the "Install" button in your browser's address bar</p>
            <button
              onClick={() => {
                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.ready.then(() => {
                    alert('✅ Service Worker is active! App can be installed.');
                  });
                } else {
                  alert('❌ Service Worker not supported');
                }
              }}
              className="test-btn"
            >
              Check Service Worker
            </button>
          </div>
          
          <div className="test-section">
            <h4>2. Request Notification Permission</h4>
            <button
              onClick={async () => {
                if ('Notification' in window) {
                  const permission = await Notification.requestPermission();
                  if (permission === 'granted') {
                    new Notification('🎉 Fleet Tracker', {
                      body: 'Notifications are now enabled!',
                      icon: '/logo192.png',
                      badge: '/logo192.png'
                    });
                  }
                } else {
                  alert('❌ Notifications not supported');
                }
              }}
              className="test-btn"
            >
              Enable Notifications
            </button>
          </div>
          
          <div className="test-section">
            <h4>3. Test Offline Mode</h4>
            <p>Open DevTools → Network → Set to "Offline" → Reload page</p>
            <button
              onClick={() => {
                alert('To test offline:\n1. Open Chrome DevTools (F12)\n2. Go to Network tab\n3. Select "Offline"\n4. Reload the page');
              }}
              className="test-btn"
            >
              Show Instructions
            </button>
          </div>
          
          <div className="test-section">
            <h4>4. App Shortcuts</h4>
            <p>After installing, right-click the app icon to see shortcuts</p>
            <ul>
              <li>Track Order</li>
              <li>Driver Dashboard</li>
              <li>Admin Panel</li>
            </ul>
          </div>
        </div>
      )
    }
  ];
  
  const renderOverview = () => (
    <div className="overview-container">
      <div className="overview-header">
        <h1>🚀 Test All New Features</h1>
        <p>Comprehensive testing dashboard for all advanced features</p>
      </div>
      
      <div className="test-order-input">
        <label>Test Order ID:</label>
        <input
          type="number"
          value={testOrderId}
          onChange={(e) => setTestOrderId(e.target.value)}
          placeholder="Enter order ID"
        />
        <span className="hint">Used for POD and Sharing features</span>
      </div>
      
      <div className="features-grid">
        {features.map((feature) => (
          <div
            key={feature.id}
            className="feature-card"
            onClick={() => setActiveFeature(feature.id)}
          >
            <div className="feature-icon">{feature.icon}</div>
            <h3>{feature.name}</h3>
            <p>{feature.description}</p>
            <button className="test-feature-btn">
              Test Feature →
            </button>
          </div>
        ))}
      </div>
      
      <div className="test-checklist">
        <h3>✅ Testing Checklist</h3>
        <div className="checklist-grid">
          <div className="checklist-item">
            <input type="checkbox" id="check1" />
            <label htmlFor="check1">🏆 View leaderboard rankings</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check2" />
            <label htmlFor="check2">🧠 Check AI predictions</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check3" />
            <label htmlFor="check3">📸 Capture delivery photo</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check4" />
            <label htmlFor="check4">✍️ Add signature</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check5" />
            <label htmlFor="check5">🔗 Generate share link</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check6" />
            <label htmlFor="check6">📱 Download QR code</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check7" />
            <label htmlFor="check7">🔔 Enable notifications</label>
          </div>
          <div className="checklist-item">
            <input type="checkbox" id="check8" />
            <label htmlFor="check8">📲 Install as PWA</label>
          </div>
        </div>
      </div>
      
      <div className="api-status">
        <h3>📡 API Endpoints Status</h3>
        <div className="status-grid">
          <div className="status-item">
            <span className="status-dot green"></span>
            <code>GET /api/gamification/leaderboard</code>
          </div>
          <div className="status-item">
            <span className="status-dot green"></span>
            <code>GET /api/predictions/predict/demand</code>
          </div>
          <div className="status-item">
            <span className="status-dot green"></span>
            <code>POST /api/sharing/pod/submit</code>
          </div>
          <div className="status-item">
            <span className="status-dot green"></span>
            <code>POST /api/sharing/share/create</code>
          </div>
          <div className="status-item">
            <span className="status-dot green"></span>
            <code>POST /api/notifications/subscribe</code>
          </div>
        </div>
      </div>
    </div>
  );
  
  return (
    <div className="test-features-page">
      <nav className="test-nav">
        <button
          className={activeFeature === 'overview' ? 'active' : ''}
          onClick={() => setActiveFeature('overview')}
        >
          📋 Overview
        </button>
        {features.map((feature) => (
          <button
            key={feature.id}
            className={activeFeature === feature.id ? 'active' : ''}
            onClick={() => setActiveFeature(feature.id)}
          >
            {feature.icon} {feature.name}
          </button>
        ))}
      </nav>
      
      <div className="test-content">
        {activeFeature === 'overview' ? (
          renderOverview()
        ) : (
          <div className="feature-test-container">
            <button
              className="back-btn"
              onClick={() => setActiveFeature('overview')}
            >
              ← Back to Overview
            </button>
            {features.find(f => f.id === activeFeature)?.component}
          </div>
        )}
      </div>
    </div>
  );
};

export default TestFeatures;
