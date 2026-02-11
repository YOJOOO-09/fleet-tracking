import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { QRCodeCanvas } from 'qrcode.react';
import './ShareOrderLink.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const ShareOrderLink = ({ orderId }) => {
  const [trackingLink, setTrackingLink] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  
  useEffect(() => {
    fetchTrackingLink();
  }, [orderId]);
  
  const fetchTrackingLink = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/api/sharing/share/order/${orderId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success && response.data.trackingLink) {
        setTrackingLink(response.data.trackingLink);
      }
    } catch (error) {
      console.error('Error fetching tracking link:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const createTrackingLink = async () => {
    setCreating(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/api/sharing/share/create`,
        {
          orderId,
          expiresInHours: 48
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setTrackingLink(response.data.trackingLink);
      }
    } catch (error) {
      console.error('Error creating tracking link:', error);
      alert('Failed to create tracking link');
    } finally {
      setCreating(false);
    }
  };
  
  const copyToClipboard = () => {
    if (trackingLink?.shareUrl) {
      navigator.clipboard.writeText(trackingLink.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  
  const shareViaWhatsApp = () => {
    if (trackingLink?.shareUrl) {
      const message = `Track your delivery in real-time: ${trackingLink.shareUrl}`;
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    }
  };
  
  const shareViaEmail = () => {
    if (trackingLink?.shareUrl) {
      const subject = 'Track Your Delivery';
      const body = `Hi,\n\nYou can track your delivery in real-time using this link:\n${trackingLink.shareUrl}\n\nThank you!`;
      const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;
    }
  };
  
  const shareViaSMS = () => {
    if (trackingLink?.shareUrl) {
      const message = `Track your delivery: ${trackingLink.shareUrl}`;
      const smsUrl = `sms:?body=${encodeURIComponent(message)}`;
      window.location.href = smsUrl;
    }
  };
  
  const downloadQRCode = () => {
    const canvas = document.querySelector('.qr-code-canvas');
    if (canvas) {
      const pngUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `order-${orderId}-qr.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };
  
  const formatExpiryDate = (dateString) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  if (loading) {
    return (
      <div className="share-loading">
        <div className="spinner-large"></div>
        <p>Loading sharing options...</p>
      </div>
    );
  }
  
  if (!trackingLink) {
    return (
      <div className="share-create-container">
        <div className="share-create-icon">🔗</div>
        <h3>Share This Order</h3>
        <p>Create a shareable tracking link that anyone can use to track this delivery in real-time</p>
        
        <div className="features-list">
          <div className="feature-item">
            <span className="feature-icon">🔒</span>
            <span>Secure & Private</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">📱</span>
            <span>Works on Any Device</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">⏱️</span>
            <span>Expires in 48 Hours</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">📊</span>
            <span>Real-Time Updates</span>
          </div>
        </div>
        
        <button
          className="create-link-btn"
          onClick={createTrackingLink}
          disabled={creating}
        >
          {creating ? (
            <>
              <span className="spinner-small"></span> Creating Link...
            </>
          ) : (
            <>
              🚀 Create Tracking Link
            </>
          )}
        </button>
      </div>
    );
  }
  
  return (
    <div className="share-container">
      <div className="share-header">
        <h3>📤 Share Tracking Link</h3>
        <div className="share-stats">
          <span className="stat-badge">👁️ {trackingLink.view_count || 0} views</span>
          <span className="stat-badge">⏰ Expires: {formatExpiryDate(trackingLink.expires_at)}</span>
        </div>
      </div>
      
      {/* Copy Link Section */}
      <div className="share-section">
        <label className="share-label">🔗 Tracking Link</label>
        <div className="link-container">
          <input
            type="text"
            className="link-input"
            value={trackingLink.shareUrl}
            readOnly
          />
          <button
            className={`copy-btn ${copied ? 'copied' : ''}`}
            onClick={copyToClipboard}
          >
            {copied ? '✓ Copied!' : '📋 Copy'}
          </button>
        </div>
      </div>
      
      {/* Share Options */}
      <div className="share-section">
        <label className="share-label">📱 Share Via</label>
        <div className="share-buttons">
          <button className="share-btn whatsapp" onClick={shareViaWhatsApp}>
            <span className="share-icon">💬</span>
            <span>WhatsApp</span>
          </button>
          <button className="share-btn email" onClick={shareViaEmail}>
            <span className="share-icon">📧</span>
            <span>Email</span>
          </button>
          <button className="share-btn sms" onClick={shareViaSMS}>
            <span className="share-icon">💬</span>
            <span>SMS</span>
          </button>
          <button className="share-btn qr" onClick={() => setShowQR(!showQR)}>
            <span className="share-icon">📱</span>
            <span>QR Code</span>
          </button>
        </div>
      </div>
      
      {/* QR Code Section */}
      {showQR && (
        <div className="qr-section">
          <label className="share-label">📱 QR Code</label>
          <div className="qr-container">
            <div className="qr-code-wrapper">
              <QRCodeCanvas
                value={trackingLink.shareUrl}
                size={200}
                level="H"
                includeMargin={true}
                className="qr-code-canvas"
              />
            </div>
            <p className="qr-instructions">
              Scan this QR code with any smartphone to track the delivery
            </p>
            <button className="download-qr-btn" onClick={downloadQRCode}>
              💾 Download QR Code
            </button>
          </div>
        </div>
      )}
      
      {/* Instructions */}
      <div className="share-instructions">
        <h4>ℹ️ How it works:</h4>
        <ol>
          <li>Share the link or QR code with your customer</li>
          <li>They can track the delivery in real-time without logging in</li>
          <li>Live location updates shown on an interactive map</li>
          <li>Link automatically expires after 48 hours for security</li>
        </ol>
      </div>
      
      {/* Preview Button */}
      <a
        href={trackingLink.shareUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="preview-btn"
      >
        👁️ Preview Tracking Page
      </a>
    </div>
  );
};

export default ShareOrderLink;
