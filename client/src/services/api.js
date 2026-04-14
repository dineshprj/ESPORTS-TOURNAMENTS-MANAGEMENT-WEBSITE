// frontend/src/services/api.js
import axios from 'axios';

// 🔌 Connect to your backend — uses env var in production, Vite proxy in dev
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests if user is logged in
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (userData) => API.post('/auth/register', userData),
  login: (credentials) => API.post('/auth/login', credentials),
  getMe: () => API.get('/auth/me')
};

// Teams APIs
export const teamsAPI = {
  getAll: () => API.get('/teams'),
  getOne: (id) => API.get(`/teams/${id}`),
  create: (teamData) => API.post('/teams', teamData),
  update: (id, teamData) => API.put(`/teams/${id}`, teamData),
  delete: (id) => API.delete(`/teams/${id}`),
  join: (id) => API.post(`/teams/${id}/join`),
  leave: (id) => API.post(`/teams/${id}/leave`)
};

// Test connection
export const testAPI = {
  ping: () => API.get('/test')
};

export default API;