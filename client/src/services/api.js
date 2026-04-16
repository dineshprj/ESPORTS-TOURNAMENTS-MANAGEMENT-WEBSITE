// client/src/services/api.js
import axios from 'axios';

// In dev: `/api` is proxied to localhost:5000 by Vite config.
// In production: set VITE_API_URL=https://your-backend.com/api
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach user JWT token to every request automatically
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle errors + retry once on network/5xx failure
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Session expired — clear storage but don't redirect (client has its own auth guard)
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Let the component handle the 401 gracefully
      return Promise.reject(error);
    }

    // Retry once on network timeouts or 5xx server errors
    if (
      !config._retried &&
      (!error.response || error.response.status >= 500)
    ) {
      config._retried = true;
      await new Promise(r => setTimeout(r, 800));
      return API(config);
    }

    return Promise.reject(error);
  }
);

// ── Auth APIs ──────────────────────────────────────────────────────────────
export const authAPI = {
  register:      (data)  => API.post('/auth/register', data),
  login:         (data)  => API.post('/auth/login', data),
  getMe:         ()      => API.get('/auth/me'),
  dashboard:     ()      => API.get('/auth/dashboard'),
  updateProfile: (data)  => API.patch('/auth/update-profile', data),
};

// ── Teams APIs ─────────────────────────────────────────────────────────────
export const teamsAPI = {
  getAll: ()            => API.get('/teams'),
  getOne: (id)          => API.get(`/teams/${id}`),
  create: (data)        => API.post('/teams', data),
  update: (id, data)    => API.put(`/teams/${id}`, data),
  delete: (id)          => API.delete(`/teams/${id}`),
  join:   (id)          => API.post(`/teams/${id}/join`),
  leave:  (id)          => API.post(`/teams/${id}/leave`),
};

// ── Tournament APIs ────────────────────────────────────────────────────────
export const tournamentsAPI = {
  getAll:  ()           => API.get('/tournaments'),
  getOne:  (id)         => API.get(`/tournaments/${id}`),
  enroll:  (id, data)   => API.post(`/tournaments/${id}/enroll`, data),
};

// ── Leaderboard ────────────────────────────────────────────────────────────
export const leaderboardAPI = {
  getAll: () => API.get('/leaderboard'),
};

// ── Certificates ───────────────────────────────────────────────────────────
export const certificatesAPI = {
  getMine: () => API.get('/certificates/my'),
  verify:  (id) => API.get(`/certificates/verify/${id}`),
};

// ── Support tickets ────────────────────────────────────────────────────────
export const supportAPI = {
  submit: (data) => API.post('/support', data),
};

// ── Platform settings (public) ─────────────────────────────────────────────
export const settingsAPI = {
  getPublic: () => API.get('/settings/public'),
};

// ── Connectivity check ─────────────────────────────────────────────────────
export const testAPI = {
  ping: () => API.get('/test'),
};

// ── User Notifications ─────────────────────────────────────────────────────
export const notificationsAPI = {
  getAll:         ()   => API.get('/notifications'),
  getUnreadCount: ()   => API.get('/notifications/unread-count'),
  markAsRead:     (id) => API.patch(`/notifications/${id}/read`),
  markAllAsRead:  ()   => API.patch('/notifications/read-all'),
  dismiss:        (id) => API.delete(`/notifications/${id}`),
  dismissAll:     ()   => API.delete('/notifications/all'),
};

export default API;