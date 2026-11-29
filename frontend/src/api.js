import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (err) => {
    const isAuthRoute = err.config?.url?.startsWith('/auth/');
    if (err.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.assign('/student/login');
    }
    return Promise.reject(err);
  }
);

export const errorMessage = (err) => {
  if (!err.response) return 'Cannot reach the server';
  return err.response.data?.msg || err.response.data?.error || 'Something went wrong';
};

export default api;
