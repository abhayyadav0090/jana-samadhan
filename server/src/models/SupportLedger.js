import mongoose from 'mongoose';
import { SUPPORT_TYPES, SUPPORT_STATUS } from '../constants.js';

const supportSchema = new mongoose.Schema({
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    industry: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: SUPPORT_TYPES, required: true },
    amount: { type: Number, min: 0, default: 0 },
    note: { type: String, default: '' },
    // The University must approve this offer before it becomes active
    status: { type: String, enum: SUPPORT_STATUS, default: 'pending_approval', index: true } 
}, { timestamps: true });

export default mongoose.model('Support', supportSchema);