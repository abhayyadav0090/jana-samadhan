import { Router } from 'express';
import User from '../models/User.js';
import Problem from '../models/Problem.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { scoreMatch } from '../services/matching.js';

const router = Router();

// Verified problems ranked by how well they fit this university's expertise
router.get('/recommendations', authenticate, requireRole('university'), async (req, res) => {
  const me = await User.findById(req.user.id);
  const problems = await Problem.find({ status: 'verified' }).lean();

  const recommendations = problems
    .map((p) => ({ ...p, matchScore: scoreMatch(p.expertiseTags, me.expertise, Boolean(me.district) && me.district === p.district) }))
    .filter((p) => p.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore || b.priorityScore - a.priorityScore);

  res.json({ recommendations });
});

export default router;
