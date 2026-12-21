import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

export const firebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID
);

let auth = null;
let googleProvider = null;

if (firebaseConfigured) {
  const sameOriginHosts = new Set(['jana-samadhan.vercel.app']);
  const authDomain =
    typeof window !== 'undefined' && sameOriginHosts.has(window.location.hostname)
      ? window.location.host
      : import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;

  const app = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  });

  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { auth, googleProvider };