import React, { useState, useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import axios from 'axios';
import './ProofOfDelivery.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const ProofOfDelivery = ({ orderId, onSubmit }) => {
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [notes, setNotes] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const signatureRef = useRef(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  
  // Get current location
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };
  
  // Handle photo upload
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Photo size must be less than 5MB');
        return;
      }
      
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };
  
  // Open camera
  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' },
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraActive(true);
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setError('Unable to access camera. Please upload a photo instead.');
    }
  };
  
  // Capture photo from camera
  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);
      
      canvas.toBlob((blob) => {
        const file = new File([blob], 'delivery-photo.jpg', { type: 'image/jpeg' });
        setPhoto(file);
        setPhotoPreview(canvas.toDataURL('image/jpeg'));
        closeCamera();
      }, 'image/jpeg', 0.9);
    }
  };
  
  // Close camera
  const closeCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };
  
  // Clear signature
  const clearSignature = () => {
    if (signatureRef.current) {
      signatureRef.current.clear();
    }
  };
  
  // Submit proof of delivery
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!photo) {
      setError('Please upload or capture a delivery photo');
      return;
    }
    
    if (!recipientName.trim()) {
      setError('Please enter recipient name');
      return;
    }
    
    if (signatureRef.current && signatureRef.current.isEmpty()) {
      setError('Please provide a signature');
      return;
    }
    
    setLoading(true);
    
    try {
      // Get current location if not already obtained
      if (!location) {
        await new Promise((resolve) => {
          getCurrentLocation();
          setTimeout(resolve, 2000);
        });
      }
      
      // Prepare form data
      const formData = new FormData();
      formData.append('orderId', orderId);
      formData.append('photo', photo);
      formData.append('signatureData', signatureRef.current.toDataURL());
      formData.append('notes', notes);
      formData.append('recipientName', recipientName);
      
      if (location) {
        formData.append('latitude', location.latitude);
        formData.append('longitude', location.longitude);
      }
      
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/api/sharing/pod/submit`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      
      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          if (onSubmit) onSubmit(response.data.proofOfDelivery);
        }, 1500);
      }
    } catch (error) {
      console.error('Error submitting proof of delivery:', error);
      setError(error.response?.data?.error || 'Failed to submit proof of delivery');
    } finally {
      setLoading(false);
    }
  };
  
  if (success) {
    return (
      <div className="pod-success">
        <div className="success-icon">✅</div>
        <h2>Delivery Confirmed!</h2>
        <p>Proof of delivery submitted successfully</p>
      </div>
    );
  }
  
  return (
    <div className="pod-container">
      <div className="pod-header">
        <h2>📸 Proof of Delivery</h2>
        <p>Capture photo and signature to complete delivery</p>
      </div>
      
      {error && (
        <div className="error-message">
          <span>⚠️</span> {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="pod-form">
        {/* Photo Section */}
        <div className="pod-section">
          <label className="section-label">1. Delivery Photo *</label>
          
          <div className="photo-actions">
            <button
              type="button"
              className="action-btn camera-btn"
              onClick={openCamera}
            >
              📷 Open Camera
            </button>
            <button
              type="button"
              className="action-btn upload-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              📁 Upload Photo
            </button>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            style={{ display: 'none' }}
          />
          
          {cameraActive && (
            <div className="camera-container">
              <video ref={videoRef} className="camera-video" />
              <div className="camera-controls">
                <button
                  type="button"
                  className="capture-btn"
                  onClick={capturePhoto}
                >
                  📸 Capture
                </button>
                <button
                  type="button"
                  className="close-btn"
                  onClick={closeCamera}
                >
                  ❌ Close
                </button>
              </div>
            </div>
          )}
          
          {photoPreview && !cameraActive && (
            <div className="photo-preview">
              <img src={photoPreview} alt="Delivery preview" />
              <button
                type="button"
                className="remove-photo"
                onClick={() => {
                  setPhoto(null);
                  setPhotoPreview(null);
                }}
              >
                🗑️ Remove
              </button>
            </div>
          )}
        </div>
        
        {/* Recipient Info */}
        <div className="pod-section">
          <label className="section-label">2. Recipient Information *</label>
          <input
            type="text"
            className="recipient-input"
            placeholder="Recipient Name"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            required
          />
        </div>
        
        {/* Signature Section */}
        <div className="pod-section">
          <label className="section-label">3. Recipient Signature *</label>
          <div className="signature-container">
            <SignatureCanvas
              ref={signatureRef}
              canvasProps={{
                className: 'signature-canvas'
              }}
              backgroundColor="#ffffff"
            />
          </div>
          <button
            type="button"
            className="clear-signature-btn"
            onClick={clearSignature}
          >
            🔄 Clear Signature
          </button>
        </div>
        
        {/* Notes */}
        <div className="pod-section">
          <label className="section-label">4. Additional Notes (Optional)</label>
          <textarea
            className="notes-textarea"
            placeholder="Left at front door, handed to security, etc..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows="3"
          />
        </div>
        
        {/* Location Info */}
        <div className="location-info">
          {location ? (
            <span className="location-success">
              📍 Location captured: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            </span>
          ) : (
            <button
              type="button"
              className="get-location-btn"
              onClick={getCurrentLocation}
            >
              📍 Get Current Location
            </button>
          )}
        </div>
        
        {/* Submit Button */}
        <button
          type="submit"
          className="submit-btn"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="spinner"></span> Submitting...
            </>
          ) : (
            <>
              ✅ Complete Delivery
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default ProofOfDelivery;
