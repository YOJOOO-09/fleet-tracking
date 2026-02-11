import React, { useEffect, useState, useCallback, useMemo, memo } from 'react';
import { GoogleMap, useLoadScript, Marker, InfoWindow, Polyline } from '@react-google-maps/api';
import './TrackingMap.css';

/**
 * 🗺️ TRACKING MAP COMPONENT with Google Maps - OPTIMIZED
 * 
 * Shows:
 * - Pickup location (green marker 📍)
 * - Delivery location (red marker 🎯)
 * - Driver's current location (blue truck 🚛)
 * - Route line connecting all points
 * 
 * Performance optimizations applied!
 */

const GOOGLE_MAPS_API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

// Map container style
const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

// Custom truck icon for driver - OPTIMIZED (smaller)
const createTruckIcon = (heading = 0) => {
  const svg = `
    <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(${heading} 16 16)">
        <path d="M16 0 C7 0 0 7 0 16 C0 28 16 40 16 40 C16 40 32 28 32 16 C32 7 25 0 16 0 Z" 
              fill="#3b82f6" stroke="white" stroke-width="2"/>
        <text x="16" y="19" font-size="14" text-anchor="middle" 
              transform="rotate(-${heading} 16 16)">🚛</text>
      </g>
    </svg>
  `;
  
  return {
    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
    scaledSize: { width: 32, height: 40 },
    anchor: { x: 16, y: 40 },
  };
};

// Pickup marker (green) - OPTIMIZED
const pickupIcon = {
  url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
    <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0 C7 0 0 7 0 16 C0 28 16 40 16 40 C16 40 32 28 32 16 C32 7 25 0 16 0 Z" 
            fill="#10b981" stroke="white" stroke-width="2"/>
      <text x="16" y="19" font-size="14" text-anchor="middle">📍</text>
    </svg>
  `),
  scaledSize: { width: 32, height: 40 },
  anchor: { x: 16, y: 40 },
};

// Delivery marker (red) - OPTIMIZED
const deliveryIcon = {
  url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
    <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0 C7 0 0 7 0 16 C0 28 16 40 16 40 C16 40 32 28 32 16 C32 7 25 0 16 0 Z" 
            fill="#ef4444" stroke="white" stroke-width="2"/>
      <text x="16" y="19" font-size="14" text-anchor="middle">🎯</text>
    </svg>
  `),
  scaledSize: { width: 32, height: 40 },
  anchor: { x: 16, y: 40 },
};

function TrackingMap({ order, driverLocation, defaultCenter = { lat: 12.9716, lng: 77.5946 } }) {
  const [map, setMap] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);
  
  // Load Google Maps API once
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });
  
  // Validation: Check if order exists
  if (!order) {
    return (
      <div className="map-loading">
        <div className="loading-spinner"></div>
        <p>Loading map...</p>
      </div>
    );
  }
  
  // Check coordinates
  const pickupLat = order.pickup_lat || order.pickup_latitude;
  const pickupLng = order.pickup_lng || order.pickup_longitude;
  const deliveryLat = order.delivery_lat || order.delivery_latitude;
  const deliveryLng = order.delivery_lng || order.delivery_longitude;
  
  if (!pickupLat || !pickupLng || !deliveryLat || !deliveryLng) {
    return (
      <div className="map-error">
        <p>⚠️ Location data not available for this order</p>
      </div>
    );
  }
  
  // Parse coordinates - Memoized
  const pickup = useMemo(() => ({
    lat: parseFloat(pickupLat),
    lng: parseFloat(pickupLng),
  }), [pickupLat, pickupLng]);
  
  const delivery = useMemo(() => ({
    lat: parseFloat(deliveryLat),
    lng: parseFloat(deliveryLng),
  }), [deliveryLat, deliveryLng]);
  
  // Handle map load - Memoized
  const onLoad = useCallback((map) => {
    setMap(map);
  }, []);
  
  // Auto-fit bounds - Only when map or locations change
  useEffect(() => {
    if (!map) return;
    
    const bounds = new window.google.maps.LatLngBounds();
    bounds.extend(pickup);
    bounds.extend(delivery);
    
    if (driverLocation && driverLocation.lat && driverLocation.lng) {
      bounds.extend({ lat: driverLocation.lat, lng: driverLocation.lng });
    }
    
    map.fitBounds(bounds);
  }, [map, pickup, delivery, driverLocation]);
  
  // Route coordinates - Memoized
  const routeCoordinates = useMemo(() => {
    const coords = [pickup];
    
    if (driverLocation && driverLocation.lat && driverLocation.lng) {
      coords.push({ lat: driverLocation.lat, lng: driverLocation.lng });
    }
    
    coords.push(delivery);
    return coords;
  }, [pickup, delivery, driverLocation]);
  
  // Handle loading states
  if (loadError) {
    return (
      <div className="map-error">
        <p>❌ Failed to load Google Maps</p>
      </div>
    );
  }
  
  if (!isLoaded) {
    return (
      <div className="map-loading">
        <div className="loading-spinner"></div>
        <p>Loading Google Maps...</p>
      </div>
    );
  }
  
  return (
    <div className="tracking-map-container">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={pickup}
        zoom={13}
        onLoad={onLoad}
        options={{
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: true,
          fullscreenControl: true,
          clickableIcons: false,
        }}
      >
        {/* Pickup Marker */}
        <Marker
          position={pickup}
          icon={pickupIcon}
          onClick={() => setSelectedMarker('pickup')}
          optimized={true}
        />
        
        {/* Delivery Marker */}
        <Marker
          position={delivery}
          icon={deliveryIcon}
          onClick={() => setSelectedMarker('delivery')}
          optimized={true}
        />
        
        {/* Driver Marker */}
        {driverLocation && driverLocation.lat && driverLocation.lng && (
          <Marker
            position={{ lat: driverLocation.lat, lng: driverLocation.lng }}
            icon={createTruckIcon(driverLocation.heading || 0)}
            onClick={() => setSelectedMarker('driver')}
            optimized={true}
          />
        )}
        
        {/* Info Windows */}
        {selectedMarker === 'pickup' && (
          <InfoWindow
            position={pickup}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="location-info">
              <h3 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>📍 Pickup Location</h3>
              <p style={{ margin: 0, fontSize: '12px' }}>{order.pickup_address || 'Pickup point'}</p>
            </div>
          </InfoWindow>
        )}
        
        {selectedMarker === 'delivery' && (
          <InfoWindow
            position={delivery}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="location-info">
              <h3 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>🎯 Delivery Location</h3>
              <p style={{ margin: 0, fontSize: '12px' }}>{order.delivery_address || 'Delivery point'}</p>
            </div>
          </InfoWindow>
        )}
        
        {selectedMarker === 'driver' && driverLocation && (
          <InfoWindow
            position={{ lat: driverLocation.lat, lng: driverLocation.lng }}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="driver-info">
              <h3 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>🚛 Driver Location</h3>
              <p style={{ margin: 0, fontSize: '12px' }}>
                Speed: {driverLocation.speed || 0} km/h
              </p>
            </div>
          </InfoWindow>
        )}
        
        {/* Route Line */}
        <Polyline
          path={routeCoordinates}
          options={{
            strokeColor: '#3b82f6',
            strokeOpacity: 0.8,
            strokeWeight: 4,
            geodesic: true,
          }}
        />
      </GoogleMap>
      
      {/* Status Badge */}
      <div className="map-status-badge">
        <span className="status-dot"></span>
        <span>Live Tracking</span>
      </div>
    </div>
  );
}

// Wrap with React.memo for performance
export default memo(TrackingMap);

/**
 * PERFORMANCE OPTIMIZATIONS:
 * 
 * 1. ✅ useLoadScript (loads API once)
 * 2. ✅ useMemo for coordinates
 * 3. ✅ useCallback for map load
 * 4. ✅ React.memo wrapper
 * 5. ✅ Optimized markers
 * 6. ✅ Smaller SVG icons
 * 7. ✅ Disabled expensive features
 * 
 * Result: Smooth real-time tracking! 🚀
 */
