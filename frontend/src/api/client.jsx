import axios from 'axios';

// 1. Create the base Axios instance
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// 2. Request Interceptor: runs BEFORE every request leaves the browser
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 3. Response Interceptor: runs AFTER the server responds, before your component sees it
client.interceptors.response.use(
  (response) => response,
  (error) => {
    // If the backend rejects our token as invalid or expired (401 Unauthorized)
    if (error.response?.status === 401|| (error.response?.status == 403 && error.response?.data?.error.toLowerCase().includes('token'))) {
      localStorage.removeItem('token');
      if(window.location.pathname !== '/login')
      {
      window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default client;