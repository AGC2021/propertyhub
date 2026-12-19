import mongoose from 'mongoose';
import crypto from 'crypto';

const partySchema = new mongoose.Schema(
  {
    title: { type: String, default: 'Mr./Ms.' },
    name: String,
    relation: String, // son/daughter/spouse of ...
    age: Number,
    pan: String,
    mobile: String,
    email: String,
    permanentAddress: String,
    currentAddress: String,
  },
  { _id: false }
);

const conditionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  addedBy: { type: String, enum: ['landlord', 'tenant', 'company'], required: true },
  addedByUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['proposed', 'accepted', 'rejected'], default: 'proposed' },
  landlordOk: { type: Boolean, default: false },
  tenantOk: { type: Boolean, default: false },
  note: String,
  at: { type: Date, default: Date.now },
});

const inventorySchema = new mongoose.Schema({ item: String, quantity: String, condition: String, remarks: String }, { _id: false });

export const AGREEMENT_STATUSES = ['draft', 'in_review', 'agreed', 'signed', 'cancelled'];

const agreementSchema = new mongoose.Schema(
  {
    number: { type: String, unique: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    status: { type: String, enum: AGREEMENT_STATUSES, default: 'draft' },
    version: { type: Number, default: 1 },

    place: String,
    executionDate: Date,

    landlord: partySchema,
    tenant: partySchema,
    coLandlords: [partySchema],
    coTenants: [partySchema],
    coTenantLiability: { type: String, default: 'joint and several' },
    occupants: [String],

    // Premises extras not on the property record
    district: String,
    parkingSlot: String,
    includedAreas: String,
    excludedAreas: String,

    // Term
    termMonths: { type: Number, default: 11 },
    startDate: Date,
    endDate: Date,
    possessionDate: Date,

    // Rent
    monthlyRent: Number,
    rentDueDay: { type: Number, default: 5 },
    paymentModes: { type: [String], default: ['bank transfer', 'UPI'] },
    proRataBasis: { type: String, enum: ['actual days in that month', '30 days'], default: 'actual days in that month' },
    escalationPercent: { type: Number, default: 0 },
    escalationFrom: String,
    paymentAccount: { name: String, bank: String, accountOrUpi: String },

    // Deposit
    securityDeposit: Number,
    depositMode: { type: String, default: 'bank transfer' },
    depositDate: Date,
    depositRefundDays: { type: Number, default: 15 },
    utilityReconcileDays: { type: Number, default: 30 },

    // Exit
    lockInMonths: { type: Number, default: 6 },
    lockInExitTerms: { type: String, default: 'the exiting party shall pay one month’s rent in lieu of the remaining lock-in period' },
    noticeDays: { type: Number, default: 30 },
    cureDays: { type: Number, default: 15 },

    // Charges & upkeep
    maintenancePaidBy: { type: String, enum: ['landlord', 'tenant', 'shared'], default: 'tenant' },
    maintenanceShareText: String,
    oneTimeChargesPaidBy: { type: String, default: 'the Landlord' },
    minorRepairLimit: { type: Number, default: 1000 },
    pets: { type: String, default: 'permitted subject to applicable law and society rules' },
    smoking: { type: String, default: 'not permitted indoors' },
    accessFrom: { type: String, default: '10:00 AM' },
    accessTo: { type: String, default: '7:00 PM' },

    // Stamping & costs
    stampDuty: Number,
    stampDutyPaidBy: { type: String, default: 'Tenant' },
    registrationFee: Number,
    registrationFeePaidBy: { type: String, default: 'Tenant' },
    otherCost: Number,
    otherCostPaidBy: { type: String, default: 'Tenant' },

    inventory: [inventorySchema],
    specialConditions: [conditionSchema],

    // Review by each side via private link
    landlordToken: { type: String, default: () => crypto.randomBytes(18).toString('hex') },
    tenantToken: { type: String, default: () => crypto.randomBytes(18).toString('hex') },
    landlordAgreedAt: Date,
    tenantAgreedAt: Date,
    signedAt: Date,

    // Police verification
    policeStation: String,
    policeRef: String,

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    history: [{ text: String, by: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

agreementSchema.pre('save', async function () {
  if (!this.number) {
    const n = await this.constructor.countDocuments();
    this.number = 'RA-' + new Date().getFullYear() + '-' + String(n + 1).padStart(5, '0');
  }
  if (this.startDate && this.termMonths) {
    const end = new Date(this.startDate);
    end.setMonth(end.getMonth() + Number(this.termMonths));
    end.setDate(end.getDate() - 1);
    this.endDate = end;
  }
});

export default mongoose.model('Agreement', agreementSchema);
