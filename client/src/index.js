import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

/**
 * 🚀 ENTRY POINT OF YOUR REACT APP
 * 
 * What happens here (step by step):
 * 
 * 1. Import React libraries
 *    - React: Core library for components
 *    - ReactDOM: Renders React to browser
 * 
 * 2. Find the #root div in index.html
 *    - document.getElementById('root')
 * 
 * 3. Create a React root
 *    - This is where React takes control
 * 
 * 4. Render the App component
 *    - Everything starts from <App />
 *    - App.js contains our entire application
 * 
 * Flow:
 * index.html → index.js → App.js → All other components
 */

// Get the root DOM element
const root = ReactDOM.createRoot(document.getElementById('root'));

// Render the entire app
root.render(
  <React.StrictMode>
    {/* StrictMode helps catch bugs during development */}
    <App />
  </React.StrictMode>
);

/**
 * Why this file is so small:
 * - It's just the bootstrap code
 * - All real logic is in App.js and other components
 * - You rarely need to edit this file
 */

// ============================================================================
// PWA SERVICE WORKER REGISTRATION
// ============================================================================

/**
 * Register Service Worker for PWA features:
 * - Offline support
 * - Push notifications
 * - Background sync
 * - Cache management
 */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then((registration) => {
        console.log('✅ PWA: Service Worker registered successfully', registration.scope);
        
        // Check for updates every hour
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1000);
      })
      .catch((error) => {
        console.log('❌ PWA: Service Worker registration failed:', error);
      });
  });
  
  // Handle service worker updates
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    console.log('🔄 PWA: Service Worker updated, reloading page...');
    window.location.reload();
  });
}
