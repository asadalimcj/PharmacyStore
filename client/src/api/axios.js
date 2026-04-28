import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });

api.interceptors.request.use((config) => {
  const auth = JSON.parse(localStorage.getItem('pharmacy-auth') || '{}');
  const token = auth?.state?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  try {
    const auth = JSON.parse(localStorage.getItem('pharmacy-auth') || '{}');
    const token = auth?.state?.token;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (error) {
    console.error('Failed to parse auth token:', error);
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('pharmacy-auth');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;