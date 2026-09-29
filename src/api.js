import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('js_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired or invalid session: clear it and send the user to the login page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.startsWith('/auth/');
    if (err.response?.status === 401 && !isAuthCall && localStorage.getItem('js_token')) {
      localStorage.removeItem('js_token');
      localStorage.removeItem('js_user');
      window.location.assign('/login');
    }
    return Promise.reject(err);
  }
);

// Turn an axios error into a message you can show on screen
export const errorMessage = (err) => err.response?.data?.error || err.message || 'Something went wrong';

export default api;
