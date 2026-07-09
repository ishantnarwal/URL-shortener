import axios from 'axios';

/**
 * Shared Axios instance. Uses relative URLs when served from the same origin
 * (Express in production) and full URL with credentials for local dev.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  withCredentials: Boolean(import.meta.env.VITE_API_URL),
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
