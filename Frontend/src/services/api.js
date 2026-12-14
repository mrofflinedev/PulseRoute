import axios from 'axios';

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const host = 'pulseroute-api-aju7' + '.onrender.com';
const API_BASE_URL = isLocal ? 'http://127.0.0.1:8000/api' : `https://${host}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
