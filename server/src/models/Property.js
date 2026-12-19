import mongoose from 'mongoose';

export const PROPERTY_TYPES = ['flat', 'villa', 'plot', 'independent_house', 'builder_floor'];
export const BHK = ['1BHK', '2BHK', '3BHK', '4BHK', '5BHK', 'NA'];
export const FURNISHING = ['fully_furnished', 'semi_furnished', 'unfurnished'];
export const PURPOSES = ['lease', 'sell', 'both'];
export const STATUSES = ['available_immediately', 'available_from', 'under_furnishing', 'occupied', 'booked', 'closed', 'inactive'];
export const KEY_HOLDERS = ['owner', 'company', 'third_party'];

const accessorySchema = new mongoose.Schema(
  { name: { type: String, required: true }, quantity: { type: Number, default: 1 }, remarks: String },
  { _id: false }
);

const mediaSchema = new mongoose.Schema(
  { url: String, kind: { type: String, enum: ['image', 'video'] }, caption: String },
  { _id: true }
);

const propertySchema = new mongoose.Schema(
  {
    code: { type: String, unique: true }, // e.g. PH-000123, used in share links
    title: { type: String, trim: true },
    description: String,

    // Location hierarchy
    country: { type: String, default: 'India' },
    state: String,
    city: String,
    pincode: String,
    sector: String,
    society: String,
    towerBlock: String,
    floor: String,
    totalFloors: Number,
    unitNumber: String,
    propertyAddress: String,
    geo: { lat: Number, lng: Number },

    // Configuration
    propertyType: { type: String, enum: PROPERTY_TYPES, default: 'flat' },
    bhk: { type: String, enum: BHK, default: 'NA' },
    furnishing: { type: String, enum: FURNISHING, default: 'unfurnished' },
    bathrooms: Number,
    toilets: Number,
    balconies: Number,
    parking: String,
    carpetArea: Number,
    superArea: Number,
    areaUnit: { type: String, default: 'sqft' },
    accessories: [accessorySchema], // Geyser, AC, Fridge, Bed, ... with remarks
    media: [mediaSchema],

    // Owner details
    owner: {
      name: String,
      phone: String,
      email: String,
      permanentAddress: String,
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },

    // Purpose & commercials (INR)
    purpose: { type: String, enum: PURPOSES, default: 'lease' },
    expectedRent: Number,
    maintenance: Number,
    securityDeposit: Number,
    leasePeriodMonths: Number,
    lockInMonths: Number,
    purchasePrice: Number, // price at which the owner bought
    expectedSaleRate: Number,
    negotiable: { type: Boolean, default: true },

    // Legal
    registered: { type: Boolean, default: false },
    possessionDate: Date,

    // Availability & status (changed by company staff)
    status: { type: String, enum: STATUSES, default: 'available_immediately' },
    availableFrom: Date,
    statusHistory: [
      {
        status: String,
        availableFrom: Date,
        note: String,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],

    // Keys & visit logistics
    keys: {
      holder: { type: String, enum: KEY_HOLDERS, default: 'owner' },
      contactName: String,
      contactPhone: String,
      availability: String, // e.g. "Mon-Sat 10am-6pm"
      advanceNoticeHours: { type: Number, default: 24 },
    },

    // Data quality
    infoStatus: { type: String, enum: ['complete', 'pending'], default: 'pending' },
    missingFields: [String],
    remarks: String,

    // Ownership / tracking
    source: { type: String, enum: ['employee', 'partner', 'owner', 'admin'], default: 'employee' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Service plan chosen by the owner (from the owner proposal)
    servicePlan: { type: String, enum: ['none', 'one_time', 'key_visit', 'pms'], default: 'none' },
    servicePlanStart: Date,
    ownerProposalSentAt: Date,
    ownerDocsStatus: { type: String, enum: ['not_started', 'incomplete', 'submitted', 'verified'], default: 'not_started' },
    ownerDocsToken: String, // private upload link for the owner
    published: { type: Boolean, default: false }, // visible on public website
    approved: { type: Boolean, default: false },
    verified: { type: Boolean, default: false }, // staff checked photos, documents and key access
    ratingAvg: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Fields that must be filled for a listing to count as "complete info"
const REQUIRED_FOR_COMPLETE = [
  ['city', 'City'], ['state', 'State'], ['pincode', 'Pincode'], ['society', 'Society'],
  ['owner.name', 'Owner name'], ['owner.phone', 'Owner phone'],
  ['keys.holder', 'Key holder'],
];

function get(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

propertySchema.methods.computeCompleteness = function () {
  const missing = REQUIRED_FOR_COMPLETE.filter(([p]) => !get(this, p)).map(([, label]) => label);
  if (this.propertyType !== 'plot') {
    if (!this.bhk || this.bhk === 'NA') missing.push('BHK');
    if (this.bathrooms == null) missing.push('Bathrooms');
  }
  if (['lease', 'both'].includes(this.purpose) && !this.expectedRent) missing.push('Expected rent');
  if (['sell', 'both'].includes(this.purpose) && !this.expectedSaleRate) missing.push('Sale rate');
  if (this.status === 'available_from' && !this.availableFrom) missing.push('Available from date');
  if (this.keys?.holder === 'third_party' && !this.keys?.contactPhone) missing.push('Key holder contact');
  if (!this.media?.some((m) => m.kind === 'image')) missing.push('Photos');
  this.missingFields = missing;
  this.infoStatus = missing.length ? 'pending' : 'complete';
};

propertySchema.pre('save', async function () {
  if (!this.code) {
    const count = await this.constructor.countDocuments();
    this.code = 'PH-' + String(count + 1).padStart(6, '0') + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
  }
  if (!this.title) {
    const parts = [this.bhk !== 'NA' ? this.bhk : '', this.furnishing?.replace('_', ' '), this.propertyType, 'in', this.society || this.sector, this.city];
    this.title = parts.filter(Boolean).join(' ');
  }
  this.computeCompleteness();
});

propertySchema.index({ city: 1, sector: 1, society: 1, status: 1 });
propertySchema.index({ title: 'text', society: 'text', sector: 'text', city: 'text' });

export default mongoose.model('Property', propertySchema);
