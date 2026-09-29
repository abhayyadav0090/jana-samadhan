import mongoose from 'mongoose';
import { PROJECT_STATUS } from '../constants.js';

const projectSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true, unique: true },
    university: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    teamName: { type: String, required: true, trim: true, maxlength: 80 },
    facultyMentor: { type: String, trim: true, maxlength: 80, default: '' },
    members: { type: [String], default: [] },
    status: { type: String, enum: PROJECT_STATUS, default: 'forming' },
    milestones: [{ _id: false, title: String, note: String, isCompleted: { type: Boolean, default: false }, at: { type: Date, default: Date.now } }],
    activeSupport: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Support' }],
    
    // REQUIRED: Stores proof for government validation
    finalHandover: {
      reportUrl: { type: String },
      deploymentNotes: { type: String },
      submittedAt: { type: Date }
    }
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);