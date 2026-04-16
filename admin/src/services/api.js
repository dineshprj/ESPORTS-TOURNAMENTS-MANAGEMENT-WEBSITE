import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor — attach admin JWT to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle auth errors + retry once on network failure
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Session expired → redirect to login
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUser');
      window.location.href = '/login';
      return Promise.reject(error);
    }

    // Retry once on network error or 5xx server error (not on 4xx client errors)
    if (
      !config._retried &&
      (!error.response || error.response.status >= 500)
    ) {
      config._retried = true;
      await new Promise(r => setTimeout(r, 1000)); // wait 1s before retry
      return api(config);
    }

    return Promise.reject(error);
  }
);

export default api;