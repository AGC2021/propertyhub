import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema({ code: String, title: String, shortName: String, bestFor: String, recommended: Boolean, charge: String, chargeNote: String, summary: String, points: [String] }, { _id: false });
const featureSchema = new mongoose.Schema({ feature: String, includedIn: [String] }, { _id: false });
const contactSchema = new mongoose.Schema({ department: String, name: String, phone: String }, { _id: false });

// Single document holding company-wide settings (proposal T&C, commercials, branding)
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'company', unique: true },
    companyName: { type: String, default: 'NestEase Realty' }, // dummy, editable in Settings
    companyPhone: { type: String, default: '+91 90000 00000' },
    companyEmail: { type: String, default: 'hello@nestease.example' },
    companyAddress: String,
    whatsappNumber: String, // with country code, digits only e.g. 919876543210
    brokerageRule: { type: String, default: 'One month rent + 18% GST, payable on agreement signing' },
    proposalTerms: {
      type: [String],
      default: [
        'Security deposit as mentioned is refundable at the end of the lease, subject to deductions for damages or dues.',
        'Rent is payable in advance on or before the 5th of every month.',
        'Lease agreement and police verification are mandatory before handover.',
        'Brokerage is non-refundable once the agreement is signed.',
        'Availability is subject to confirmation at the time of booking.',
      ],
    },
    agreementTemplate: { type: mongoose.Schema.Types.Mixed }, // overrides utils/agreementTemplate.js when set
    logoUrl: String,
    website: { type: String, default: 'www.nestease.example' },
    // Service proposal sent to property owners. {{placeholders}} are filled automatically:
    // {{ownerName}} {{unitNumber}} {{towerBlock}} {{society}} {{sector}} {{city}} {{companyName}} {{rent}}
    // Proposal sent to prospective renters after a visit / enquiry. Placeholders:
    // {{renterName}} {{propertyTitle}} {{society}} {{city}} {{rent}} {{deposit}} {{companyName}}
    renterProposal: {
      subject: { type: String, default: 'Your proposal for {{propertyTitle}} - {{companyName}}' },
      tagline: { type: String, default: 'Verified homes. Clear costs. Easy move-in.' },
      greeting: { type: String, default: 'Dear {{renterName}},' },
      intro: {
        type: String,
        default: 'Thank you for your interest in the {{home}} at {{society}}, {{city}}. Here is everything you need to make your decision, with clear costs and no surprises.',
      },
      whyUs: {
        type: [String],
        default: [
          'Verified homes: every listing is checked by our team before it goes live',
          'Transparent costs: rent, deposit and our charges shown upfront',
          'Paperwork handled: agreement and police verification done for you',
          'Support after move-in: one contact for maintenance and owner coordination',
        ],
      },
      steps: {
        type: [String],
        default: ['Confirm your interest', 'Pay a token to block the home', 'Sign the agreement and complete police verification', 'Pay the deposit and move in'],
      },
      closing: { type: String, default: 'Homes like this get booked fast. Reply to this message or call us to block it today.' },
    },
    ownerProposal: {
      subject: { type: String, default: 'Rental service offer for your flat {{unitNumber}} at {{society}} - {{companyName}}' },
      greeting: { type: String, default: 'Dear Mr/Ms {{ownerName}},' },
      intro: {
        type: String,
        default:
          'Greetings from {{companyName}}! Thank you for considering us. We are pleased to share our rental service offer for your flat {{unitNumber}} at {{society}}, {{city}}. Please choose the option that suits you best.',
      },
      options: {
        type: [optionSchema],
        default: [
          {
            code: 'one_time',
            title: 'Option 1 - One-time rental service',
            shortName: 'Rental Service',
            bestFor: 'Owners who want a good tenant quickly',
            charge: '15 days rent + GST',
            chargeNote: 'Payable after agreement execution',
            summary: 'We find and finalise the right tenant for you as per your preferences.',
            points: [
              'Listing and marketing of your property on our website, partner portals and social media from day one.',
              'Site visits handled by our team; only screened tenants are shown your property.',
              'Tenant background and KYC verification before finalising.',
              'Pre-handover inspection with a detailed photo report shared with you.',
              'Rental agreement, police verification and handover to the new tenant.',
              'Agreement renewal after the tenure at Rs. 1,000 + GST.',
              'Optional discounted quotes for painting, deep cleaning, pest control and repairs.',
            ],
          },
          {
            code: 'key_visit',
            title: 'Option 1.1 - Key and visit management',
            shortName: 'Key & Visit',
            bestFor: 'Owners who already have a tenant lead',
            charge: 'Rs. 7,000 + GST',
            chargeNote: 'Payable after agreement execution',
            summary: 'For tenants you find yourself through references, brokers or agents.',
            points: [
              'We hold the keys and show the property to your prospective tenants.',
              'We meet and evaluate the prospective tenant on your behalf if you cannot be present.',
              'Agreement and handover support.',
            ],
          },
          {
            code: 'pms',
            title: 'Option 2 - Property management service',
            shortName: 'Full Management',
            recommended: true,
            bestFor: 'NRIs, out-station and busy owners',
            charge: '30 days rent + GST / year',
            chargeNote: 'Valid for 1 year, renewable',
            summary: 'End-to-end management for NRIs, out-station and busy owners, with minimal involvement from you.',
            points: [
              'Everything in Option 1, plus free tenant replacement during the year.',
              'Tenant exit check, damage assessment and deposit settlement support.',
              'Agreement renewal every 11 months.',
              'Quarterly inspection with prior notice to the tenant, and a report to you.',
              'Single point of contact for tenant requests, maintenance and association complaints.',
              'Detailed inventory of fittings and fixtures maintained across tenants.',
              'Rent follow-up and monthly status updates.',
            ],
          },
        ],
      },
      tagline: { type: String, default: 'Verified tenants. Zero hassle. Your property, cared for.' },
      whyUs: {
        type: [String],
        default: [
          'Verified tenants: KYC, employer check and police verification before handover',
          'Faster renting: listed on our website and partner portals within 24 hours',
          'Live updates: visit feedback and offers shared with you on WhatsApp',
          'No upfront fee: pay only after the agreement is signed',
        ],
      },
      steps: {
        type: [String],
        default: [
          'Register free and choose your plan',
          'We inspect, photograph and list your property',
          'We show it to screened tenants and share feedback',
          'Agreement, police verification and handover done by us',
        ],
      },
      comparison: {
        type: [featureSchema],
        default: [
          { feature: 'Marketing on website, portals and social media', includedIn: ['one_time', 'pms'] },
          { feature: 'Site visits and key management', includedIn: ['one_time', 'key_visit', 'pms'] },
          { feature: 'Tenant evaluation on your behalf', includedIn: ['one_time', 'key_visit', 'pms'] },
          { feature: 'KYC, background and police verification', includedIn: ['one_time', 'pms'] },
          { feature: 'Rental agreement and handover', includedIn: ['one_time', 'key_visit', 'pms'] },
          { feature: 'Pre-handover inspection with photo report', includedIn: ['one_time', 'pms'] },
          { feature: 'Quarterly inspections and reports', includedIn: ['pms'] },
          { feature: 'Rent follow-up and tenant requests', includedIn: ['pms'] },
          { feature: 'Exit check and deposit settlement', includedIn: ['pms'] },
          { feature: 'Free tenant replacement for 1 year', includedIn: ['pms'] },
        ],
      },
      howToRegister: {
        type: String,
        default: 'Registration is free. Reply to this message or use the link below and a dedicated property manager will be assigned to you.',
      },
      registerLink: String,
      note: { type: String, default: 'No upfront payment. Our service charge is payable only after the service is delivered.' },
      closing: { type: String, default: 'For any clarification, please call us. We will be happy to help.' },
      contacts: {
        type: [contactSchema],
        default: [
          { department: 'Rentals', name: 'Rental Desk', phone: '+91 90000 00001' },
          { department: 'Buy / Sell', name: 'Sales Desk', phone: '+91 90000 00002' },
          { department: 'Services and repairs', name: 'Service Desk', phone: '+91 90000 00003' },
        ],
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Setting', settingSchema);
