// Fills the database with demo data. Run with: npm run seed
// WARNING: it deletes all existing users, problems and projects first.
import 'dotenv/config';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import Problem from './models/Problem.js';
import Project from './models/Project.js';
import Support from './models/SupportLedger.js';
import { computePriority } from './services/matching.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed in production.');
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI);
await Promise.all([User.deleteMany({}), Problem.deleteMany({}), Project.deleteMany({}), Support.deleteMany({})]);

const PASSWORD = 'Password@123';
const passwordHash = await bcrypt.hash(PASSWORD, 10);
const [citizen, nit, ism, industry, gov] = await User.create([
  { name: 'Demo Citizen', email: 'citizen@demo.in', role: 'citizen', district: 'Ranchi', passwordHash },
  { name: 'NIT Jamshedpur', email: 'nit@demo.in', role: 'university', organization: 'NIT Jamshedpur', district: 'Jamshedpur', expertise: ['civil engineering', 'water resources', 'agriculture', 'electronics'], passwordHash },
  { name: 'IIT (ISM) Dhanbad', email: 'ism@demo.in', role: 'university', organization: 'IIT (ISM) Dhanbad', district: 'Dhanbad', expertise: ['chemical engineering', 'geology', 'environmental science', 'water resources'], passwordHash },
  { name: 'Demo Industry', email: 'industry@demo.in', role: 'industry', organization: 'Demo CSR Foundation', passwordHash },
  { name: 'Demo Government Officer', email: 'gov@demo.in', role: 'government', organization: 'Dept. of Disaster Management', passwordHash },
]);

const make = (title, description, district, lat, lng, category, urgency, impact, expertiseTags, status = 'verified') => ({
  title, description, district, location: { lat, lng }, reporter: citizen._id, status, category, urgency, impact,
  ...computePriority(urgency, impact), expertiseTags, aiSummary: description.slice(0, 120), aiSource: 'fallback',
});

const [flood, water, soil, pending, filter, roads] = await Problem.create([
  make('Flood warning system failure', 'Sirens and river gauges near the embankment have not worked for two monsoons, leaving several villages without early warning.', 'Ranchi', 23.34, 85.31, 'Disaster Management - Early Warning', 5, 5, ['civil engineering', 'data science', 'electronics']),
  make('Contaminated groundwater in hand pumps', 'Hand pumps in the colony give yellow water with a chemical smell, and many families report stomach illness.', 'Jamshedpur', 22.8, 86.2, 'Water & Sanitation', 4, 4, ['water resources', 'chemical engineering', 'public health']),
  make('Soil erosion destroying farmland', 'Every rainy season the topsoil on our slopes washes away and crop yields keep dropping for farmers in the block.', 'Bokaro', 23.67, 86.15, 'Agriculture', 3, 4, ['agriculture', 'environmental science', 'civil engineering']),
  make('Streetlights not working on main road', 'The whole stretch near the market has had no working streetlights for months and accidents are increasing.', 'Ranchi', 23.36, 85.33, 'Public Safety', 3, 3, ['electrical engineering', 'urban planning'], 'pending_verification'),
  make('Low-cost water filtration needed', 'Villages near the mine depend on ponds; a cheap community filter would help hundreds of residents.', 'Dhanbad', 23.8, 86.43, 'Water & Sanitation', 4, 4, ['water resources', 'chemical engineering'], 'in_progress'),
  make('Rural road washed out', 'The bridge approach collapsed last year and buses no longer reach the village.', 'Dhanbad', 23.79, 86.44, 'Infrastructure & Roads', 3, 3, ['civil engineering', 'urban planning'], 'solved'),
]);

const [filterProject] = await Project.create([
  { problem: filter._id, university: ism._id, teamName: 'AquaClean Team', facultyMentor: 'Dr. Sharma', members: ['Asha', 'Ravi', 'Meera'], status: 'in_progress',
    milestones: [{ title: 'Field survey done', note: 'Collected samples from 6 ponds' }],
    activeSupport: [] },
  { problem: roads._id, university: nit._id, teamName: 'RoadFix', facultyMentor: 'Dr. Kumar', members: ['Neha', 'Imran'], status: 'deployed',
    milestones: [{ title: 'Pilot completed and handed to the block office' }] },
]);

console.log(`Seeded. Log in with any of these (password ${PASSWORD}):`);
console.log('  citizen@demo.in | nit@demo.in | ism@demo.in | industry@demo.in | gov@demo.in');
await Support.create({ project: filterProject._id, industry: industry._id, type: 'prototyping', note: 'We can fabricate the filter housing', status: 'active' });
filterProject.activeSupport.push((await Support.findOne({ project: filterProject._id }))._id);
await filterProject.save();
void [flood, water, soil, pending, gov];
await mongoose.disconnect();
