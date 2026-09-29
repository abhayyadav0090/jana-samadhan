import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Where each account type lands after login
export const ROLE_HOME = {
  citizen: '/submit',
  university: '/university',
  industry: '/industry',
  government: '/government',
};


const loginWithFirebase = async (idToken, profile) => {
  const { data } = await api.post('/auth/firebase', { idToken, profile });
  localStorage.setItem('token', data.token); // apne existing login jaisa hi
  setUser(data.user);
  return data.user;
};
