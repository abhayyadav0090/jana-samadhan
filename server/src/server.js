import 'dotenv/config'; // must stay first so env vars exist before other modules read them
import dns from 'node:dns';
import mongoose from 'mongoose';
import app from './app.js';

// Some home/college networks have DNS that can't resolve Atlas hosts; use public DNS
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 15000,
    // Antivirus / proxies on some networks break Atlas certificate checks (was set in the original project)
    tls: true,
    tlsAllowInvalidCertificates: process.env.MONGO_STRICT_TLS !== 'true',
  });
} catch (err) {
  console.error('MongoDB connection failed:', err.message);
  if (err.reason) console.error('Details:', String(err.reason).slice(0, 500));
  console.error('Check MONGODB_URI in server/.env and that your IP is allowed in Atlas > Network Access.');
  process.exit(1);
}
console.log('MongoDB connected');
console.log(process.env.GEMINI_API_KEY ? `AI: Gemini enabled (${process.env.AI_MODEL || 'gemini-2.5-flash'})` : 'AI: no GEMINI_API_KEY, using keyword fallback');
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));