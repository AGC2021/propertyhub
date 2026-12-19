import mongoose from 'mongoose';

export const LEAD_STAGES = ['new', 'contacted', 'visit_scheduled', 'visited', 'proposal_sent', 'negotiation', 'agreement', 'closed', 'lost'];
export const LEAD_SOURCES = ['website', 'telecaller', 'partner', 'walk_in', 'whatsapp', 'facebook', 'portal', 'referral', 'other'];

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    lookingFor: { type: String, enum: ['rent', 'buy'], default: 'rent' },
    interest: { type: String, enum: ['rent', 'buy', 'list_property', 'service', 'general'], default: 'rent' },
    service: String, // e.g. painting, deep-cleaning (from service pages)
    city: String,
    requirement: String, // e.g. "2BHK semi furnished in Sector 62, budget 25k"
    budgetMax: Number,
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
    source: { type: String, enum: LEAD_SOURCES, default: 'website' },
    sourceDetail: String, // e.g. utm / portal name
    stage: { type: String, enum: LEAD_STAGES, default: 'new' },
    lostReason: String,

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Renter background (positive / negative profile)
    renterProfile: {
      employer: String,
      designation: String,
      workBackground: String,
      monthlyIncome: Number,
      familySize: Number,
      flag: { type: String, enum: ['positive', 'neutral', 'negative'], default: 'neutral' },
      flagNotes: String,
    },

    visits: [
      {
        property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
        scheduledAt: Date,
        visitedAt: Date,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        feedback: String,
        interested: Boolean,
      },
    ],
    activity: [
      {
        type: { type: String }, // call, note, stage_change, proposal, email, whatsapp
        text: String,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
    followUpAt: Date,
    kycStatus: { type: String, enum: ['not_started', 'incomplete', 'submitted', 'verified'], default: 'not_started' },
    kycToken: String, // private upload link for the renter
    proposalSentAt: Date,

    // Closure: agreement signed + security deposit paid
    agreementSigned: { type: Boolean, default: false },
    depositPaid: { type: Boolean, default: false },
    depositAmount: Number,
    dealValue: Number, // monthly rent or sale value
    companyRevenue: Number, // brokerage earned
    closedAt: Date,
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    closedByType: { type: String, enum: ['employee', 'partner'] },
  },
  { timestamps: true }
);

leadSchema.index({ stage: 1, assignedTo: 1, createdAt: -1 });

export default mongoose.model('Lead', leadSchema);
