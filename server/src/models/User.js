import mongoose from 'mongoose';
import { ROLES } from '../constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: function () { return !this.firebaseUid; }, select: false },
    firebaseUid: { type: String, unique: true, sparse: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    organization: { type: String, trim: true, maxlength: 120, default: '' },
    district: { type: String, trim: true, maxlength: 60, default: '' },
    expertise: { type: [String], default: [] }, // universities only
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.passwordHash; // never send the hash to the client
        delete ret.firebaseUid;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model('User', userSchema);