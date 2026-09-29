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
