import { Router } from 'express';
import Lead, { LEAD_STAGES } from '../models/Lead.js';
import Property from '../models/Property.js';
import Setting from '../models/Setting.js';
import { requireAuth, requireStaffOrPartner } from '../middleware/auth.js';
import { scopeFilter } from '../utils/hierarchy.js';
import path from 'path';
import { buildProposalPdf, renterProposalHtml, renterProposalText, renterVars } from '../utils/proposal.js';
import { fill } from '../utils/proposalKit.js';
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
import { sendEmail, whatsappLink } from '../utils/notify.js';

const r = Router();
export const getSettings = async () => (await Setting.findOne({ key: 'company' })) || (await Setting.create({ key: 'company' }));

// Public enquiry from the website / shared links (?src=facebook etc.)
r.post('/enquiry', async (req, res) => {
  const { name, phone, email, message, propertyCode, src, interest, service, city } = req.body;
  if (!name || !/^\+?\d[\d\s-]{8,}$/.test(String(phone || ''))) return res.status(400).json({ error: 'Name and a valid phone number are required' });
  const property = propertyCode ? await Property.findOne({ code: propertyCode, published: true }) : null;
  const sources = ['website', 'whatsapp', 'facebook', 'portal', 'referral'];
  const lead = await Lead.create({
    name, phone, email,
    requirement: message,
    interest: ['rent', 'buy', 'list_property', 'service', 'general'].includes(interest) ? interest : 'rent',
    service: service ? String(service).slice(0, 60) : undefined,
    city: city ? String(city).slice(0, 60) : undefined,
    property: property?._id,
    source: sources.includes(src) ? src : src ? 'other' : 'website',
    sourceDetail: src,
    assignedTo: property?.assignedTo,
    partner: property?.partner,
    activity: [{ type: 'note', text: 'Enquiry from website' + (service ? ` for ${service}` : interest === 'list_property' ? ' to list a property' : '') + (src ? ` (${src})` : '') }],
  });
  res.status(201).json({ ok: true, id: lead._id });
});

// Public visit request: respects the key holder's advance-notice time
r.post('/visit-request', async (req, res) => {
  const { name, phone, email, propertyCode, preferredAt, src } = req.body;
  if (!name || !/^\+?\d[\d\s-]{8,}$/.test(String(phone || ''))) return res.status(400).json({ error: 'Name and a valid phone number are required' });
  const property = await Property.findOne({ code: propertyCode, published: true });
  if (!property) return res.status(404).json({ error: 'Property not found' });
  const when = new Date(preferredAt);
  const notice = property.keys?.advanceNoticeHours ?? 24;
  const earliest = new Date(Date.now() + notice * 3600e3);
  if (isNaN(when) || when < earliest) {
    return res.status(400).json({ error: `Please choose a time at least ${notice} hours from now (after ${earliest.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })})` });
  }
  let lead = await Lead.findOne({ phone, stage: { $nin: ['closed', 'lost'] } });
  if (!lead) {
    lead = new Lead({ name, phone, email, source: ['whatsapp', 'facebook', 'portal', 'referral'].includes(src) ? src : 'website', sourceDetail: src, assignedTo: property.assignedTo, partner: property.partner });
  }
  lead.property = property._id;
  lead.visits.push({ property: property._id, scheduledAt: when });
  lead.followUpAt = when;
  if (['new', 'contacted'].includes(lead.stage)) lead.stage = 'visit_scheduled';
  lead.activity.push({ type: 'note', text: `Visit requested for ${property.code} at ${when.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}` });
  await lead.save();
  res.status(201).json({ ok: true });
});

r.use(requireAuth, requireStaffOrPartner);

r.get('/', async (req, res) => {
  const filter = await scopeFilter(req.user);
  ['stage', 'source', 'assignedTo', 'interest'].forEach((k) => req.query[k] && (filter[k] = req.query[k]));
  if (req.query.flag) filter['renterProfile.flag'] = req.query.flag;
  if (req.query.q) {
    const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [{ $or: [{ name: rx }, { phone: rx }, { email: rx }] }];
  }
  const leads = await Lead.find(filter).populate('property', 'code title city society').populate('assignedTo partner', 'name role').sort({ updatedAt: -1 }).limit(500);
  res.json(leads);
});

async function loadScoped(req, res) {
  const lead = await Lead.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)) });
  if (!lead) res.status(404).json({ error: 'Lead not found' });
  return lead;
}

r.get('/:id', async (req, res) => {
  const lead = await loadScoped(req, res);
  if (lead) res.json(await lead.populate([{ path: 'property' }, { path: 'visits.property', select: 'code title' }, { path: 'assignedTo partner closedBy activity.by visits.by', select: 'name role' }]));
});

r.post('/', async (req, res) => {
  const { name, phone, email } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'Name and phone are required' });
  const isPartner = req.user.role === 'partner';
  const { kycToken, kycStatus, ...body } = req.body;
  const lead = await Lead.create({
    ...body,
    stage: 'new',
    source: req.body.source || (isPartner ? 'partner' : 'telecaller'),
    createdBy: req.user._id,
    assignedTo: req.body.assignedTo || (isPartner ? undefined : req.user._id),
    partner: isPartner ? req.user._id : req.body.partner,
    activity: [{ type: 'note', text: 'Lead created', by: req.user._id }],
  });
  res.status(201).json(lead);
});

const EDITABLE = ['name', 'phone', 'email', 'lookingFor', 'requirement', 'budgetMax', 'property', 'source', 'sourceDetail', 'assignedTo', 'partner', 'renterProfile', 'followUpAt', 'lostReason', 'dealValue', 'depositAmount', 'companyRevenue'];

r.put('/:id', async (req, res) => {
  const lead = await loadScoped(req, res);
  if (!lead) return;
  EDITABLE.forEach((k) => req.body[k] !== undefined && lead.set(k, req.body[k]));
  if (req.body.stage && req.body.stage !== lead.stage) {
    if (!LEAD_STAGES.includes(req.body.stage)) return res.status(400).json({ error: 'Invalid stage' });
    if (req.body.stage === 'closed') return res.status(400).json({ error: 'Use the close action to close a lead' });
    lead.activity.push({ type: 'stage_change', text: `${lead.stage} -> ${req.body.stage}`, by: req.user._id });
    lead.stage = req.body.stage;
  }
  await lead.save();
  res.json(lead);
});

r.post('/:id/activity', async (req, res) => {
  const lead = await loadScoped(req, res);
  if (!lead) return;
  lead.activity.push({ type: req.body.type || 'note', text: req.body.text, by: req.user._id });
  if (req.body.followUpAt) lead.followUpAt = req.body.followUpAt;
  if (lead.stage === 'new' && req.body.type === 'call') lead.stage = 'contacted';
  await lead.save();
  res.json(lead);
});

// Renter proposal: full content in the email body (HTML) and WhatsApp text, PDF attached.
async function sendProposal(lead, property, user) {
  const settings = await getSettings();
  const pdf = await buildProposalPdf({ lead, property, settings, uploadDir: UPLOAD_DIR });
  const text = renterProposalText({ lead, property, settings });
  let email = { sent: false, reason: 'No email on lead' };
  if (lead.email) {
    email = await sendEmail({
      to: lead.email,
      subject: fill(settings.renterProposal.subject, renterVars({ lead, property, settings })),
      text,
      html: renterProposalHtml({ lead, property, settings }),
      attachments: [{ filename: `Proposal-${property.code}.pdf`, content: pdf }],
    });
  }
  lead.proposalSentAt = new Date();
  lead.activity.push({ type: 'proposal', text: `Proposal for ${property.code} ${email.sent ? 'emailed' : 'generated (email ' + email.reason + ')'}`, by: user._id });
  return { email, whatsapp: whatsappLink(lead.phone, text) };
}

// Log a site visit. Only name/phone/email are needed; proposal goes out immediately.
r.post('/visit', async (req, res) => {
  const { name, phone, email, propertyId, feedback, interested, leadId } = req.body;
  const property = await Property.findById(propertyId);
  if (!property) return res.status(400).json({ error: 'Select a property' });
  let lead = leadId ? await Lead.findOne({ _id: leadId, ...(await scopeFilter(req.user)) }) : await Lead.findOne({ phone });
  if (!lead) {
    if (!name || !phone) return res.status(400).json({ error: 'Name and phone are required' });
    const isPartner = req.user.role === 'partner';
    lead = new Lead({ name, phone, email, source: isPartner ? 'partner' : 'walk_in', createdBy: req.user._id, assignedTo: isPartner ? property.assignedTo : req.user._id, partner: isPartner ? req.user._id : property.partner });
  } else if (email && !lead.email) lead.email = email;
  lead.property = property._id;
  lead.visits.push({ property: property._id, visitedAt: new Date(), by: req.user._id, feedback, interested });
  if (['new', 'contacted', 'visit_scheduled'].includes(lead.stage)) lead.stage = 'visited';
  const out = await sendProposal(lead, property, req.user);
  if (lead.stage === 'visited') lead.stage = 'proposal_sent';
  await lead.save();
  res.status(201).json({ lead, ...out });
});

r.post('/:id/proposal', async (req, res) => {
  const lead = await loadScoped(req, res);
  if (!lead) return;
  const property = await Property.findById(req.body.propertyId || lead.property);
  if (!property) return res.status(400).json({ error: 'Lead has no property selected' });
  const out = await sendProposal(lead, property, req.user);
  if (['new', 'contacted', 'visit_scheduled', 'visited'].includes(lead.stage)) lead.stage = 'proposal_sent';
  await lead.save();
  res.json({ lead, ...out });
});

r.get('/:id/proposal.pdf', async (req, res) => {
  const lead = await loadScoped(req, res);
  if (!lead) return;
  const property = await Property.findById(req.query.propertyId || lead.property);
  if (!property) return res.status(400).json({ error: 'Lead has no property selected' });
  const pdf = await buildProposalPdf({ lead, property, settings: await getSettings(), uploadDir: UPLOAD_DIR });
  res.type('application/pdf').set('Content-Disposition', `inline; filename="Proposal-${property.code}.pdf"`).send(pdf);
});

// Close: agreement signed + security deposit received. Credits employee or partner.
r.post('/:id/close', async (req, res) => {
  const lead = await loadScoped(req, res);
  if (!lead) return;
  const { agreementSigned, depositPaid, depositAmount, dealValue, companyRevenue } = req.body;
  if (!agreementSigned || !depositPaid) return res.status(400).json({ error: 'A lead closes only when the agreement is signed and the security deposit is paid' });
  if (!lead.property) return res.status(400).json({ error: 'Lead has no property selected' });
  Object.assign(lead, { agreementSigned: true, depositPaid: true, depositAmount, dealValue, companyRevenue, stage: 'closed', closedAt: new Date() });
  const creditPartner = lead.partner && (req.user.role === 'partner' || !lead.assignedTo);
  lead.closedBy = creditPartner ? lead.partner : lead.assignedTo || req.user._id;
  lead.closedByType = creditPartner ? 'partner' : 'employee';
  lead.activity.push({ type: 'stage_change', text: 'Closed: agreement signed and deposit paid', by: req.user._id });
  await lead.save();
  const property = await Property.findById(lead.property);
  property.status = 'occupied';
  property.statusHistory.push({ status: 'occupied', note: `Closed via lead ${lead.name}`, by: req.user._id });
  await property.save();
  res.json(lead);
});

export default r;
