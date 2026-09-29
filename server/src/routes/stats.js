import { Router } from 'express';
import Problem from '../models/Problem.js';
import Project from '../models/Project.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, requireRole('government'), async (req, res) => {
  const [statusCounts, projects, byCategory] = await Promise.all([
    Problem.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Project.find().select('status').populate('problem', 'district').lean(),
    Problem.aggregate([
      { $match: { status: { $in: ['pending_verification', 'verified', 'in_progress', 'solved'] } } },
      { $group: { _id: '$category', n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ]),
  ]);

  const count = Object.fromEntries(statusCounts.map((s) => [s._id, s.n]));
  const deployed = projects.filter((p) => p.status === 'deployed').length;

  const districts = {};
  for (const p of projects) {
    const region = p.problem?.district;
    if (!region) continue;
    districts[region] ??= { region, deployed: 0, inProgress: 0 };
    districts[region][p.status === 'deployed' ? 'deployed' : 'inProgress'] += 1;
  }

  res.json({
    totals: {
      activeProblems: (count.pending_verification || 0) + (count.verified || 0) + (count.in_progress || 0),
      pendingReview: count.pending_verification || 0,
      teamsDeployed: projects.length,
      solutionsImplemented: deployed,
      duplicatesCaught: count.duplicate || 0,
    },
    byDistrict: Object.values(districts),
    byCategory: byCategory.map((c) => ({ category: c._id, count: c.n })),
  });
});

export default router;
