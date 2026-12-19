import { Router } from 'express';
import path from 'path';
import Property from '../models/Property.js';
import { requireAuth, requireStaffOrPartner } from '../middleware/auth.js';
import { scopeFilter } from '../utils/hierarchy.js';
import { buildOwnerProposalPdf, ownerProposalText, ownerProposalHtml, ownerVars, fill } from '../utils/ownerProposal.js';
import Lead from '../models/Lead.js';
import { buildProposalPdf } from '../utils/proposal.js';
import { sendEmail, whatsappLink } from '../utils/notify.js';
import { getSettings } from './leads.js';

const r = Router();
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
r.use(requireAuth, requireStaffOrPartner);

// Owner details come from a saved property (propertyId) or are typed in directly (new owner prospect).
async function resolve(req) {
  const src = { ...req.query, ...req.body };
  const settings = await getSettings();
  let property = null;
  if (src.propertyId) {
    property = await Property.findOne({ _id: src.propertyId, ...(await scopeFilter(req.user)) });
    if (!property) throw Object.assign(new Error('Property not found'), { status: 404 });
  }
  const owner = property ? property.owner : { name: src.ownerName, phone: src.phone, email: src.email, unitNumber: src.unitNumber, society: src.society, city: src.city };
  if (src.sample) Object.assign(owner, { name: 'Sample Owner', unitNumber: 'A-1203', society: 'Green Heights', city: 'Noida' });
  return { settings, property, owner, vars: ownerVars({ property, owner, settings }) };
}

r.get('/owner.pdf', async (req, res) => {
  const { settings, vars } = await resolve(req);
  const pdf = await buildOwnerProposalPdf({ settings, vars, uploadDir: UPLOAD_DIR });
  res.type('application/pdf').set('Content-Disposition', 'inline; filename="Owner-Proposal.pdf"').send(pdf);
});

r.post('/owner', async (req, res) => {
  const { settings, property, owner, vars } = await resolve(req);
  if (!owner?.name || !(owner.phone || owner.email)) return res.status(400).json({ error: 'Owner name and a phone number or email are required' });
  const pdf = await buildOwnerProposalPdf({ settings, vars, uploadDir: UPLOAD_DIR });
  const text = ownerProposalText(settings, vars);
  let email = { sent: false, reason: 'No owner email' };
  if (owner.email) {
    email = await sendEmail({
      to: owner.email,
      subject: fill(settings.ownerProposal.subject, vars),
      text,
      html: ownerProposalHtml(settings, vars),
      attachments: [{ filename: 'Service-Proposal.pdf', content: pdf }],
    });
  }
  if (property) {
    property.ownerProposalSentAt = new Date();
    await property.save();
  }
  res.json({ email, whatsapp: owner.phone ? whatsappLink(owner.phone, text) : null });
});

// Preview of the renter proposal with sample data (Settings page)
r.get('/renter-sample.pdf', async (_req, res) => {
  const settings = await getSettings();
  const property = (await Property.findOne({ published: true })) || new Property({ code: 'PH-SAMPLE', title: '2BHK semi furnished flat in Green Heights, Noida', society: 'Green Heights', city: 'Noida', bhk: '2BHK', furnishing: 'semi_furnished', expectedRent: 24000, securityDeposit: 48000, leasePeriodMonths: 11 });
  const pdf = await buildProposalPdf({ lead: new Lead({ name: 'Sample Renter', phone: '9000000000' }), property, settings, uploadDir: UPLOAD_DIR });
  res.type('application/pdf').send(pdf);
});

export default r;
