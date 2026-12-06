import mongoose from 'mongoose';
import { CATEGORIES, PROBLEM_STATUS, PRIORITIES } from '../constants.js';

const problemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    district: { type: String, required: true, trim: true, maxlength: 60 },
    location: { lat: Number, lng: Number },
    media: [{ _id: false, url: String, mimetype: String }],
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    status: { type: String, enum: PROBLEM_STATUS, default: 'pending_verification', index: true },

    // Filled in by the AI engine (or the keyword fallback)
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    urgency: { type: Number, min: 1, max: 5, default: 3 },
    impact: { type: Number, min: 1, max: 5, default: 3 },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    priorityScore: { type: Number, default: 60 },
    expertiseTags: { type: [String], default: [] },
    aiSummary: { type: String, default: '' },
    // UPDATE: Changed 'claude' to 'gemini' to prevent validation failures
    aiSource: { type: String, enum: ['gemini', 'fallback', 'duplicate'], default: 'fallback' },
    flagged: { type: Boolean, default: false },
    flagReason: { type: String, default: '' },

    // NEW: Required for Semantic Similarity & Vector Search
    // select: false ensures we don't accidentally send a massive 768-float array to the frontend on every fetch
    embedding: { type: [Number], select: false }, 

    // Duplicate handling: repeat reports strengthen the original instead of creating new work
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' },
    reportCount: { type: Number, default: 1 },

    // Human verification by government
    reviewNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // SLA tracking, Appeals, Community Upvotes & Citizen Closure Confirmation
    slaDueAt: { type: Date },
    escalatedAt: { type: Date },
    appealNote: { type: String, default: '' },
    appealedAt: { type: Date },
    supporters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    supportCount: { type: Number, default: 0 },
    citizenFeedback: { type: String, default: '' },
    reopenCount: { type: Number, default: 0 },

    // NEW: University Marketplace Bidding System
    interestedUniversities: [{
        universityId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        proposal: { type: String, required: true, maxlength: 2000 },
        date: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
);

export default mongoose.model('Problem', problemSchema);