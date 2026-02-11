import axios from 'axios';

/**
 * 🔌 API SERVICE - Connects Frontend to Backend
 *
 * FIXED VERSION
 * - Correct baseURL includes `/api`
 * - Works with AuthContext login/register
 * - Matches backend routes exactly
 */

// ✅ Base URL of backend (IMPORTANT: includes /api)
const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ==================== INTERCEPTORS ====================

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log(
      `📤 API Request: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`
    );
    return config;
  },
  (error) => {
    console.error('📤 Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(
      `📥 API Response: ${response.config.url}`,
      response.data
    );
    return response;
  },
  (error) => {
    console.error(
      '📥 API Response Error:',
      error.response?.data || error.message
    );

    if (error.response?.status === 401) {
      console.warn('⚠️ Unauthorized - logging out');
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// ==================== AUTH ====================

export const loginUser = (email, password) => {
  return api.post('/auth/login', { email, password });
};

export const registerUser = (data) => {
  return api.post('/auth/register', data);
};

export const getCurrentUser = () => {
  return api.get('/auth/me');
};

// ==================== ORDERS ====================

export const getOrders = (params = {}) =>
  api.get('/orders', { params });

export const getOrderById = (id) =>
  api.get(`/orders/${id}`);

export const getOrderByNumber = (orderNumber) =>
  api.get(`/orders/track/${orderNumber}`);

export const createOrder = (orderData) =>
  api.post('/orders', orderData);

export const createPublicBooking = (bookingData) =>
  api.post('/orders/public-booking', bookingData);

export const updateOrderStatus = (id, status) =>
  api.patch(`/orders/${id}/status`, { status });

export const assignDriver = (orderId, driverId, vehicleId) =>
  api.patch(`/orders/${orderId}/assign`, {
    driver_id: driverId,
    vehicle_id: vehicleId,
  });

export const cancelOrder = (id) =>
  api.delete(`/orders/${id}`);

// ==================== DRIVERS ====================

export const getDrivers = (params = {}) =>
  api.get('/drivers', { params });

export const getDriverById = (id) =>
  api.get(`/drivers/${id}`);

export const createDriver = (driverData) =>
  api.post('/drivers', driverData);

// ==================== VEHICLES ====================

export const getVehicles = (params = {}) =>
  api.get('/vehicles', { params });

export const getVehicleById = (id) =>
  api.get(`/vehicles/${id}`);

export const createVehicle = (vehicleData) =>
  api.post('/vehicles', vehicleData);

// ==================== ANALYTICS ====================

export const getAnalytics = (range = '7days') =>
  api.get(`/analytics?range=${range}`);

export default api;
