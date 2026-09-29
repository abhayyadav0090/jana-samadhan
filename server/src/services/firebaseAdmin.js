import { readFileSync } from 'node:fs';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Deployed: key comes from the FIREBASE_SERVICE_ACCOUNT variable.
// Local: key comes from server/serviceAccountKey.json.
const keyPath = new URL('../../serviceAccountKey.json', import.meta.url);
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : JSON.parse(readFileSync(keyPath, 'utf8'));

const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(serviceAccount) });

export const firebaseAuth = getAuth(app);