import { readFileSync } from 'node:fs';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Key file location: server/serviceAccountKey.json
const keyPath = new URL('../../serviceAccountKey.json', import.meta.url);

const app = getApps().length
  ? getApps()[0]
  : initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });

export const firebaseAuth = getAuth(app);