
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8002/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bhojpur_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const currentPath = window.location.pathname;

    // Only redirect when an authenticated session becomes invalid.
    if (
      status === 401 &&
      localStorage.getItem('bhojpur_token') &&
      !['/login', '/register'].includes(currentPath)
    ) {
      localStorage.removeItem('bhojpur_token');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
