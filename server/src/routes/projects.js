import { Router } from 'express';
import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Support from '../models/SupportLedger.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { ApiError } from '../middleware/error.js';
import { SUPPORT_TYPES } from '../constants.js';

const router = Router();

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid ID format');
};

// 1. Industry Partner: Submit an offer of support to a specific project
router.post('/:id/support', authenticate, requireRole('industry'), async (req, res) => {
  checkId(req.params.id);
  const { type, amount, note } = req.body;

  if (!SUPPORT_TYPES.includes(type)) {
    throw new ApiError(400, 'Invalid support type.');
  }

  if (type === 'funding' && (!amount || amount <= 0)) {
    throw new ApiError(400, 'Funding offers must include a valid amount.');
  }

  const project = await Project.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Project not found.');
  if (['deployed', 'abandoned'].includes(project.status)) {
    throw new ApiError(400, 'Cannot offer support to a closed project.');
  }

  const existingOffer = await Support.findOne({
    project: project._id,
    industry: req.user.id,
    status: 'pending_approval'
  });

  if (existingOffer) {
    throw new ApiError(409, 'You already have a pending offer for this project.');
  }

  const supportOffer = await Support.create({
    project: project._id,
    industry: req.user.id,
    type,
    amount: type === 'funding' ? amount : 0,
    note
  });

  res.status(201).json({ message: 'Support offer sent to the university for review.', supportOffer });
});

// 2. University: Review and Accept/Reject an industry offer
router.patch('/:projectId/support/:supportId', authenticate, requireRole('university'), async (req, res) => {
  checkId(req.params.projectId);
  checkId(req.params.supportId);
  const { action } = req.body; // 'accept' or 'reject'

  if (!['accept', 'reject'].includes(action)) {
    throw new ApiError(400, 'Action must be accept or reject.');
  }

  const project = await Project.findById(req.params.projectId);
  if (!project) throw new ApiError(404, 'Project not found.');

  if (String(project.university) !== String(req.user.id)) {
    throw new ApiError(403, 'You do not have permission to manage this project.');
  }

  const offer = await Support.findOne({ _id: req.params.supportId, project: project._id });
  if (!offer) throw new ApiError(404, 'Support offer not found.');
  if (offer.status !== 'pending_approval') {
    throw new ApiError(400, `Offer has already been ${offer.status}.`);
  }

  offer.status = action === 'accept' ? 'active' : 'rejected';
  await offer.save();

  if (action === 'accept') {
    project.activeSupport.push(offer._id);
    await project.save();
  }

  res.status(200).json({ message: `Offer ${action}ed successfully.`, offer });
});

// 3. Any authenticated user: View project details with populated active support
router.get('/:id', authenticate, async (req, res) => {
  checkId(req.params.id);

  const project = await Project.findById(req.params.id)
    .populate('problem', 'title description district category priority')
    .populate('university', 'name')
    .populate({
      path: 'activeSupport',
      populate: { path: 'industry', select: 'name organization' }
    });

  if (!project) throw new ApiError(404, 'Project not found.');

  let pendingOffers = [];
  if (req.user.role === 'university' && String(project.university._id) === String(req.user.id)) {
    pendingOffers = await Support.find({ project: project._id, status: 'pending_approval' })
      .populate('industry', 'name organization');
  }

  res.status(200).json({ project, pendingOffers });
});

// 4. University: Submit the project for final government validation
router.patch('/:id/submit-for-validation', authenticate, requireRole('university'), async (req, res) => {
  checkId(req.params.id);
  const { reportUrl, deploymentNotes } = req.body;

  if (!reportUrl || !deploymentNotes) {
    throw new ApiError(400, 'You must provide a final report URL (video/doc) and deployment notes to request validation.');
  }

  const project = await Project.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Project not found.');

  if (String(project.university) !== String(req.user.id)) {
    throw new ApiError(403, 'You do not own this project.');
  }

  if (!['in_progress', 'piloting'].includes(project.status)) {
    throw new ApiError(400, 'Only active or piloting projects can be submitted for validation.');
  }

  project.status = 'pending_validation';
  project.finalHandover = {
    reportUrl,
    deploymentNotes,
    submittedAt: new Date()
  };

  await project.save();
  res.status(200).json({ message: 'Project submitted for government validation.', project });
});

// 5. Government: The Final Judge (Sign-off or Reject)
router.patch('/:id/signoff', authenticate, requireRole('government'), async (req, res) => {
  checkId(req.params.id);
  const { decision, feedback } = req.body;

  if (!['approve', 'reject'].includes(decision)) {
    throw new ApiError(400, 'Decision must be approve or reject.');
  }

  const project = await Project.findById(req.params.id).populate('problem');
  if (!project) throw new ApiError(404, 'Project not found.');

  if (project.status !== 'pending_validation') {
    throw new ApiError(400, 'This project is not awaiting validation.');
  }

  if (decision === 'approve') {
    project.status = 'deployed';
    await mongoose.model('Problem').findByIdAndUpdate(project.problem._id, { status: 'solved' });
  } else {
    project.status = 'in_progress';
    if (!feedback) {
      throw new ApiError(400, 'You must provide feedback when rejecting a deployment.');
    }
  }

  project.milestones.push({
    title: decision === 'approve' ? 'Government Sign-off Approved' : 'Government Sign-off Rejected',
    note: feedback || 'Deployment verified and approved by authorities.',
    isCompleted: true,
    at: new Date()
  });

  await project.save();
  res.status(200).json({ message: `Project deployment ${decision}d.`, project });
});

export default router;