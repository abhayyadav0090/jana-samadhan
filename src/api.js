import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

let pendingSlow = 0;
const listeners = new Set();
const notify = () => listeners.forEach((cb) => cb(pendingSlow > 0));

export const onSlowServer = (cb) => {
  listeners.add(cb);
  cb(pendingSlow > 0);
  return () => listeners.delete(cb);
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('js_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const timer = setTimeout(() => {
    pendingSlow += 1;
    config._countedSlow = true;
    notify();
  }, 2500);
  config._slowTimer = timer;
  return config;
});

const clearSlowTimer = (config) => {
  if (!config) return;
  clearTimeout(config._slowTimer);
  if (config._countedSlow) {
    pendingSlow = Math.max(0, pendingSlow - 1);
    config._countedSlow = false;
    notify();
  }
};

// Expired or invalid session: clear it and send the user to the login page
api.interceptors.response.use(
  (res) => {
    clearSlowTimer(res.config);
    return res;
  },
  (err) => {
    clearSlowTimer(err.config);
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
