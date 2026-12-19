import mongoose from 'mongoose';

// Hierarchy: superadmin (L1) > manager (L2) > employee (L3). Partners can have sub-partners.
// Owners and renters are external users. "reportsTo" allows any depth of hierarchy.
export const ROLES = ['superadmin', 'manager', 'employee', 'partner', 'owner', 'renter'];
export const STAFF_ROLES = ['superadmin', 'manager', 'employee'];
export const ROLE_LEVEL = { superadmin: 1, manager: 2, employee: 3, partner: 3, owner: 9, renter: 9 };

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'renter' },
    designation: String, // e.g. Telecaller, Field Executive, Area Manager
    reportsTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    areas: [String], // cities / sectors this user covers
    active: { type: Boolean, default: true },
    partnerInfo: {
      companyName: String,
      reraNumber: String,
      commissionType: { type: String, enum: ['percent', 'fixed'], default: 'percent' },
      commissionValue: Number,
      bankDetails: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
