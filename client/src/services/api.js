import axios from 'axios';

/**
 * Axios instance configured with the backend base URL.
 * Using an instance means we don't repeat the base URL in every request.
 * The URL comes from the VITE_API_URL environment variable.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token (if present) to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the token is missing/expired, clear it and send user to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthRequest = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem('bf_token');
      localStorage.removeItem('bf_user');
      // Force AuthProvider to drop its in-memory session too.
      window.dispatchEvent(new Event('bf:session-expired'));
      // Public pages stay usable. Protected pages are handled by ProtectedRoute
      // once the auth state updates; a hard redirect avoids a stuck screen.
      const protectedPath =
        window.location.pathname.startsWith('/buyers') ||
        window.location.pathname.startsWith('/export');
      if (protectedPath && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ----- Auth API helpers -----
export const getSetupStatus = () => api.get('/auth/setup-status');
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// ----- Buyer (saved records) API helpers -----

export const getBuyers = (params = {}) => api.get('/buyers', { params });
export const getBuyerById = (id) => api.get(`/buyers/${id}`);
export const createBuyer = (data) => api.post('/buyers', data);
export const updateBuyer = (id, data) => api.put(`/buyers/${id}`, data);
export const deleteBuyer = (id) => api.delete(`/buyers/${id}`);
export const getBuyerStats = () => api.get('/buyers/stats/summary');

// ----- Buyer discovery (search module) API helpers -----
// This talks to our backend /api/discover-buyers endpoint.
// The backend currently uses sample data, but can be switched to a real
// business-data API later without changing the frontend.

export const discoverBuyers = (params = {}) => api.get('/discover-buyers', { params });
export const getDiscoverFilters = () => api.get('/discover-buyers/filters');

export default api;
