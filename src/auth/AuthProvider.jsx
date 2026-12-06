import { useState } from 'react';
import api from '../api';
import { AuthContext } from './AuthContext';

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('js_user'));
  } catch {
    return null;
  }
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);

  const saveSession = ({ token, user }) => {
    localStorage.setItem('js_token', token);
    localStorage.setItem('js_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const login = async (email, password) => saveSession((await api.post('/auth/login', { email, password })).data);
  const loginDemo = async (role) => saveSession((await api.post('/auth/demo', { role })).data);
  const register = async (details) => saveSession((await api.post('/auth/register', details)).data);

  const loginWithFirebase = async (idToken, profile) => {
    const { data } = await api.post('/auth/firebase', { idToken, profile });
    if (!data.token) throw new Error('Please verify your email first.');
    return saveSession(data);
  };

  const logout = () => {
    localStorage.removeItem('js_token');
    localStorage.removeItem('js_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, loginDemo, register, loginWithFirebase, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;