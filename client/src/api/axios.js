import axios from 'axios';

/**
 * Shared Axios instance configured for session cookies.
 * withCredentials: true sends the session cookie on every request.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
