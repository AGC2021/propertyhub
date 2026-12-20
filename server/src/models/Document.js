import mongoose from 'mongoose';

// Document types and which party they belong to
export const DOC_TYPES = {
  // Identity
  aadhaar: { label: 'Aadhaar card', group: 'id' },
  pan: { label: 'PAN card', group: 'id' },
  passport: { label: 'Passport', group: 'id' },
  voter_id: { label: 'Voter ID', group: 'id' },
  driving_licence: { label: 'Driving licence', group: 'id' },
  // Address
  address_proof: { label: 'Address proof (utility bill, bank statement, rent agreement)', group: 'address' },
  // Renter extras
  photo: { label: 'Passport-size photo', group: 'photo' },
  employment_proof: { label: 'Employment proof (ID card or offer letter)', group: 'employment' },
  salary_slip: { label: 'Salary slip / income proof', group: 'employment' },
  // Owner property papers
  sale_deed: { label: 'Sale deed / registry', group: 'ownership' },
  allotment_letter: { label: 'Allotment / possession letter', group: 'ownership' },
  property_tax: { label: 'Property tax receipt', group: 'property_bill' },
  electricity_bill: { label: 'Latest electricity bill', group: 'property_bill' },
  society_noc: { label: 'Society NOC', group: 'other' },
  authority_letter: { label: 'Authority letter / power of attorney', group: 'other' },
  other: { label: 'Other document', group: 'other' },
};

// What each party must provide for their KYC to count as complete (one verified doc per group)
export const REQUIRED_GROUPS = {
  renter: [['id', 'Identity proof'], ['address', 'Permanent address proof'], ['photo', 'Photo'], ['employment', 'Employment or income proof']],
  owner: [['id', 'Identity proof'], ['ownership', 'Ownership proof'], ['property_bill', 'Property tax or electricity bill']],
};

const documentSchema = new mongoose.Schema(
  {
    party: { type: String, enum: ['renter', 'owner'], required: true },
    partyName: String,
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' }, // renter KYC
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' }, // owner papers
    docType: { type: String, enum: Object.keys(DOC_TYPES), required: true },
    docNumberLast4: String, // only the last 4 digits are kept
    note: String,
    file: { name: String, storedAs: String, mime: String, size: Number },
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    rejectReason: String,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedVia: { type: String, enum: ['staff', 'link'], default: 'staff' },
  },
  { timestamps: true }
);
documentSchema.index({ lead: 1 });
documentSchema.index({ property: 1 });
documentSchema.index({ status: 1, createdAt: -1 });

// Summarise KYC completeness for a set of documents belonging to one party
export function kycSummary(docs, party) {
  const groups = REQUIRED_GROUPS[party].map(([g, label]) => {
    const inGroup = docs.filter((d) => DOC_TYPES[d.docType]?.group === g);
    const state = inGroup.some((d) => d.status === 'verified') ? 'verified' : inGroup.some((d) => d.status === 'pending') ? 'pending' : inGroup.length ? 'rejected' : 'missing';
    return { group: g, label, state };
  });
  const status = groups.every((g) => g.state === 'verified') ? 'verified'
    : groups.every((g) => g.state === 'verified' || g.state === 'pending') ? 'submitted'
    : docs.length ? 'incomplete' : 'not_started';
  return { status, groups };
}

export default mongoose.model('Document', documentSchema);
