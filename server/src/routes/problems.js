import { Router } from 'express';
import fs from 'node:fs/promises';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Problem from '../models/Problem.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { ApiError } from '../middleware/error.js';
import { analyseProblem, generateEmbedding } from '../services/ai.js';
import { computePriority } from '../services/matching.js';
import { CATEGORIES, PRIORITIES } from '../constants.js';

const router = Router();

// Each submission can call the AI, so keep it from being abused.
const submitLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

const removeFiles = (files = []) => Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));
const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid id');
};

// Citizen: submit a problem. Runs Gemini vector duplicate check + AI analysis before saving.
router.post('/', authenticate, requireRole('citizen'), submitLimiter, upload.array('media', 3), async (req, res) => {
  const files = req.files || [];
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const district = String(req.body.district || '').trim();
    
    if (title.length < 5 || title.length > 120) throw new ApiError(400, 'Title must be 5 to 120 characters');
    if (description.length < 20 || description.length > 2000) throw new ApiError(400, 'Description must be 20 to 2000 characters');
    if (!district) throw new ApiError(400, 'District is required');

    const lat = parseFloat(req.body.lat);
    const lng = parseFloat(req.body.lng);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

    const fullText = `${title} ${description}`;
    
    // 1. Generate the vector embedding using Gemini (null if no key / API error)
    const vector = await generateEmbedding(fullText);
    let duplicate = null;

    // 2. Semantic duplicate check using Atlas Vector Search.
    //    Wrapped in try/catch: if the Atlas index doesn't exist yet, we just skip the check
    //    instead of failing the whole submission.
    if (vector) {
      try {
        const searchResults = await Problem.aggregate([
          {
            $vectorSearch: {
              index: 'vector_index', // must match the index name created in Atlas
              path: 'embedding',
              queryVector: vector,
              numCandidates: 100,
              limit: 1,
            },
          },
          {
            $project: {
              _id: 1,
              category: 1,
              urgency: 1,
              impact: 1,
              priority: 1,
              priorityScore: 1,
              expertiseTags: 1,
              aiSummary: 1,
              score: { $meta: 'vectorSearchScore' },
            },
          },
        ]);
        if (searchResults.length > 0 && searchResults[0].score >= 0.9) {
          duplicate = searchResults[0];
        }
      } catch (err) {
        console.warn('Vector duplicate check skipped:', err.message);
      }
    }

    let fields;
    if (duplicate) {
      // Inherit properties from the original report
      fields = {
        category: duplicate.category,
        urgency: duplicate.urgency,
        impact: duplicate.impact,
        priority: duplicate.priority,
        priorityScore: duplicate.priorityScore,
        expertiseTags: duplicate.expertiseTags,
        aiSummary: duplicate.aiSummary,
        aiSource: 'duplicate',
        status: 'duplicate',
        duplicateOf: duplicate._id,
        embedding: vector 
      };
      await Problem.updateOne({ _id: duplicate._id }, { $inc: { reportCount: 1 } });
    } else {
      // Analyze as a brand new problem
      const firstImage = files.find((f) => f.mimetype.startsWith('image/'));
      const ai = await analyseProblem({ title, description, district }, firstImage);
      
      fields = {
        category: ai.category,
        urgency: ai.urgency,
        impact: ai.impact,
        ...computePriority(ai.urgency, ai.impact),
        expertiseTags: ai.expertiseTags,
        aiSummary: ai.summary,
        aiSource: ai.source,
        flagged: ai.flagged,
        flagReason: ai.flagReason,
        embedding: vector
      };
    }

    const problem = await Problem.create({
      title,
      description,
      district,
      ...(hasCoords && { location: { lat, lng } }),
      media: files.map((f) => ({ url: `/uploads/${f.filename}`, mimetype: f.mimetype })),
      reporter: req.user.id,
      ...fields,
    });

    res.status(201).json({
      problem,
      duplicate: Boolean(duplicate),
      message: duplicate
        ? 'A similar problem is already reported. We added your report to it, which raises its importance.'
        : 'Problem received. It is now waiting for human verification.',
    });
  } catch (err) {
    await removeFiles(files);
    throw err;
  }
});

// Citizen: my own reports
router.get('/mine', authenticate, requireRole('citizen'), async (req, res) => {
  const problems = await Problem.find({ reporter: req.user.id }).sort({ createdAt: -1 }).limit(50);
  res.json({ problems });
});

// Government sees everything (filterable); universities and industry see verified work only.
router.get('/', authenticate, requireRole('government', 'university', 'industry'), async (req, res) => {
  const filter = {};
  if (req.user.role === 'government') {
    if (req.query.status) filter.status = String(req.query.status);
  } else {
    filter.status = { $in: ['verified', 'assigned', 'in_progress', 'solved'] };
  }
  if (req.query.category) filter.category = String(req.query.category);
  if (req.query.district) filter.district = String(req.query.district);

  const problems = await Problem.find(filter)
    .sort({ priorityScore: -1, reportCount: -1, createdAt: -1 })
    .limit(100)
    .populate('reporter', 'name organization');
  res.json({ problems });
});

// Government: human verification before a problem becomes an official project
router.patch('/:id/review', authenticate, requireRole('government'), async (req, res) => {
  checkId(req.params.id);
  const { decision, note = '', category, priority } = req.body;
  if (!['approve', 'reject'].includes(decision)) throw new ApiError(400, 'decision must be "approve" or "reject"');

  const update = { status: decision === 'approve' ? 'verified' : 'rejected', reviewNote: String(note).slice(0, 500), reviewedBy: req.user.id };
  if (decision === 'approve') {
    if (CATEGORIES.includes(category)) update.category = category;
    if (PRIORITIES.includes(priority)) update.priority = priority;
  }

  const problem = await Problem.findOneAndUpdate({ _id: req.params.id, status: 'pending_verification' }, update, { new: true });
  if (!problem) throw new ApiError(409, 'Problem not found or already reviewed');
  res.json({ problem });
});

// University Marketplace - Express Interest in solving a problem
router.post('/:id/express-interest', authenticate, requireRole('university'), async (req, res) => {
  checkId(req.params.id);
  const { proposalText } = req.body;
  
  if (!proposalText || proposalText.length < 50) {
      throw new ApiError(400, 'Please provide a brief proposal (min 50 characters) on how your department will tackle this.');
  }

  const problem = await Problem.findById(req.params.id);
  if (!problem || problem.status !== 'verified') {
      throw new ApiError(400, 'Problem is either not verified yet or does not exist.');
  }

  // Prevent double-bidding
  const alreadyInterested = problem.interestedUniversities?.some(uni => String(uni.universityId) === String(req.user.id));
  if (alreadyInterested) {
      throw new ApiError(409, 'Your university has already expressed interest in this problem.');
  }

  problem.interestedUniversities.push({
      universityId: req.user.id,
      proposal: proposalText,
      date: new Date()
  });

  await problem.save();
  res.status(200).json({ message: 'Interest registered successfully. Waiting for government assignment.', problem });
});

export default router;