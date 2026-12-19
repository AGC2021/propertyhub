import { Router } from 'express';
import Agreement from '../models/Agreement.js';
import Lead from '../models/Lead.js';
import Property from '../models/Property.js';
import { requireAuth, requireStaffOrPartner } from '../middleware/auth.js';
import { scopeFilter } from '../utils/hierarchy.js';
import { buildAgreementBlocks } from '../utils/agreementContent.js';
import { agreementDocx, agreementHtml, policeLetterDocx } from '../utils/agreementRender.js';
import { sendEmail, whatsappLink } from '../utils/notify.js';
import { getSettings } from './leads.js';
import Document, { DOC_TYPES } from '../models/Document.js';

const r = Router();
const site = () => process.env.PUBLIC_SITE_URL || '';
const SIDE_LABEL = { landlord: 'Landlord', tenant: 'Tenant', company: 'Company' };

// Fields staff may edit directly
const EDITABLE = ['place', 'executionDate', 'landlord', 'tenant', 'coLandlords', 'coTenants', 'coTenantLiability', 'occupants', 'district', 'parkingSlot', 'includedAreas', 'excludedAreas',
  'termMonths', 'startDate', 'possessionDate', 'monthlyRent', 'rentDueDay', 'paymentModes', 'proRataBasis', 'escalationPercent', 'escalationFrom', 'paymentAccount',
  'securityDeposit', 'depositMode', 'depositDate', 'depositRefundDays', 'utilityReconcileDays', 'lockInMonths', 'lockInExitTerms', 'noticeDays', 'cureDays',
  'maintenancePaidBy', 'maintenanceShareText', 'oneTimeChargesPaidBy', 'minorRepairLimit', 'pets', 'smoking', 'accessFrom', 'accessTo',
  'stampDuty', 'stampDutyPaidBy', 'registrationFee', 'registrationFeePaidBy', 'otherCost', 'otherCostPaidBy', 'inventory', 'policeStation', 'policeRef'];

// Any change after review starts needs both sides to agree again
function reopen(a, why, by) {
  if (a.landlordAgreedAt || a.tenantAgreedAt || a.status === 'agreed') {
    a.landlordAgreedAt = undefined;
    a.tenantAgreedAt = undefined;
    a.version += 1;
    if (a.status === 'agreed') a.status = 'in_review';
  }
  a.history.push({ text: why, by });
}

function refreshStatus(a) {
  const pending = a.specialConditions.some((c) => c.status === 'proposed');
  if (a.status !== 'signed' && a.status !== 'cancelled' && a.landlordAgreedAt && a.tenantAgreedAt && !pending) a.status = 'agreed';
}

async function blocksFor(a, draft) {
  const [property, settings] = await Promise.all([Property.findById(a.property), getSettings()]);
  return { property, settings, blocks: buildAgreementBlocks({ agreement: a, property, settings, draft }) };
}

async function sendDocx(a, res) {
  const draft = !['agreed', 'signed'].includes(a.status);
  const { settings, blocks } = await blocksFor(a, draft);
  const buf = await agreementDocx(blocks, { number: a.number, companyName: settings.companyName, draft });
  res.set('Content-Disposition', `attachment; filename="Rent-Agreement-${a.number}${draft ? '-DRAFT' : ''}.docx"`)
    .type('application/vnd.openxmlformats-officedocument.wordprocessingml.document').send(buf);
}

function publicView(a, side, html) {
  return {
    side,
    number: a.number,
    status: a.status,
    version: a.version,
    landlordName: a.landlord?.name,
    tenantName: a.tenant?.name,
    youAgreed: !!(side === 'landlord' ? a.landlordAgreedAt : a.tenantAgreedAt),
    otherAgreed: !!(side === 'landlord' ? a.tenantAgreedAt : a.landlordAgreedAt),
    conditions: a.specialConditions.map((c) => ({ _id: c._id, text: c.text, addedBy: c.addedBy, status: c.status, landlordOk: c.landlordOk, tenantOk: c.tenantOk })),
    html,
  };
}

// ---------- Public review by landlord or tenant (private link) ----------
async function byToken(token) {
  const a = await Agreement.findOne({ $or: [{ landlordToken: token }, { tenantToken: token }], status: { $ne: 'cancelled' } });
  if (!a) throw Object.assign(new Error('This link is invalid or has expired'), { status: 404 });
  return { a, side: a.landlordToken === token ? 'landlord' : 'tenant' };
}

r.get('/review/:token', async (req, res) => {
  const { a, side } = await byToken(req.params.token);
  const { blocks } = await blocksFor(a, a.status !== 'agreed' && a.status !== 'signed');
  res.json(publicView(a, side, agreementHtml(blocks)));
});

r.get('/review/:token/agreement.docx', async (req, res) => {
  const { a } = await byToken(req.params.token);
  await sendDocx(a, res);
});

r.post('/review/:token/conditions', async (req, res) => {
  const { a, side } = await byToken(req.params.token);
  if (a.status === 'signed') return res.status(400).json({ error: 'This agreement is already signed' });
  const text = String(req.body.text || '').trim();
  if (text.length < 5) return res.status(400).json({ error: 'Please write the condition' });
  a.specialConditions.push({ text: text.slice(0, 2000), addedBy: side, [side + 'Ok']: true });
  if (a.status === 'draft') a.status = 'in_review';
  reopen(a, `${SIDE_LABEL[side]} proposed a special condition`, SIDE_LABEL[side]);
  await a.save();
  res.json({ ok: true });
});

r.post('/review/:token/conditions/:cid', async (req, res) => {
  const { a, side } = await byToken(req.params.token);
  const c = a.specialConditions.id(req.params.cid);
  if (!c || c.status !== 'proposed') return res.status(400).json({ error: 'This condition can no longer be changed' });
  if (req.body.decision === 'accept') {
    c[side + 'Ok'] = true;
    if (c.landlordOk && c.tenantOk) c.status = 'accepted';
  } else {
    c.status = 'rejected';
    c.note = `Rejected by ${SIDE_LABEL[side]}`;
  }
  a.history.push({ text: `${SIDE_LABEL[side]} ${req.body.decision === 'accept' ? 'accepted' : 'rejected'} a special condition`, by: SIDE_LABEL[side] });
  refreshStatus(a);
  await a.save();
  res.json({ ok: true });
});

r.post('/review/:token/agree', async (req, res) => {
  const { a, side } = await byToken(req.params.token);
  if (a.specialConditions.some((c) => c.status === 'proposed' && !c[side + 'Ok'])) {
    return res.status(400).json({ error: 'Please accept or reject the pending special conditions first' });
  }
  a[side + 'AgreedAt'] = new Date();
  a.history.push({ text: `${SIDE_LABEL[side]} agreed to version ${a.version}`, by: SIDE_LABEL[side] });
  refreshStatus(a);
  await a.save();
  res.json({ ok: true, status: a.status });
});

// ---------- Staff ----------
r.use(requireAuth, requireStaffOrPartner);

async function loadScoped(req) {
  const a = await Agreement.findById(req.params.id);
  if (!a) throw Object.assign(new Error('Agreement not found'), { status: 404 });
  const lead = await Lead.findOne({ _id: a.lead, ...(await scopeFilter(req.user)) }, '_id');
  if (!lead) throw Object.assign(new Error('Agreement not found'), { status: 404 });
  return a;
}

r.get('/', async (req, res) => {
  const leads = await Lead.find({ ...(await scopeFilter(req.user)), ...(req.query.lead ? { _id: req.query.lead } : {}) }, '_id');
  const list = await Agreement.find({ lead: { $in: leads.map((l) => l._id) } }).populate('property', 'code title').sort({ updatedAt: -1 }).limit(200);
  res.json(list);
});

// Create a draft prefilled from the lead (tenant) and property (owner, rent, deposit, inventory)
r.post('/', async (req, res) => {
  const lead = await Lead.findOne({ _id: req.body.leadId, ...(await scopeFilter(req.user)) });
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  if (!lead.property) return res.status(400).json({ error: 'Select a property on the lead first' });
  const existing = await Agreement.findOne({ lead: lead._id, status: { $ne: 'cancelled' } });
  if (existing) return res.json(existing);
  const p = await Property.findById(lead.property);
  const start = new Date(Math.max(Date.now(), p.availableFrom ? new Date(p.availableFrom).getTime() : 0));
  start.setHours(0, 0, 0, 0);
  const a = await Agreement.create({
    lead: lead._id,
    property: p._id,
    place: p.city,
    landlord: { name: p.owner?.name, mobile: p.owner?.phone, email: p.owner?.email, permanentAddress: p.owner?.permanentAddress },
    tenant: { name: lead.name, mobile: lead.phone, email: lead.email },
    termMonths: p.leasePeriodMonths || 11,
    startDate: start,
    possessionDate: start,
    monthlyRent: p.expectedRent,
    securityDeposit: p.securityDeposit,
    lockInMonths: p.lockInMonths ?? 6,
    parkingSlot: '',
    inventory: (p.accessories || []).map((x) => ({ item: x.name, quantity: String(x.quantity || 1), condition: 'Working', remarks: x.remarks || '' })),
    createdBy: req.user._id,
    history: [{ text: 'Draft created from lead and property', by: req.user.name }],
  });
  if (['proposal_sent', 'visited', 'negotiation'].includes(lead.stage)) lead.stage = 'agreement';
  lead.activity.push({ type: 'note', text: `Agreement ${a.number} drafted`, by: req.user._id });
  await lead.save();
  res.status(201).json(a);
});

r.get('/:id', async (req, res) => {
  const a = await loadScoped(req);
  await a.populate([{ path: 'property', select: 'code title city state society owner ownerDocsStatus' }, { path: 'lead', select: 'name phone email stage kycStatus' }]);
  res.json(a);
});

r.get('/:id/preview', async (req, res) => {
  const a = await loadScoped(req);
  const { blocks } = await blocksFor(a, !['agreed', 'signed'].includes(a.status));
  res.json({ html: agreementHtml(blocks) });
});

r.put('/:id', async (req, res) => {
  const a = await loadScoped(req);
  if (a.status === 'signed') return res.status(400).json({ error: 'Signed agreements cannot be edited' });
  EDITABLE.forEach((k) => req.body[k] !== undefined && a.set(k, req.body[k]));
  reopen(a, 'Details updated by staff', req.user.name);
  await a.save();
  res.json(a);
});

r.post('/:id/conditions', async (req, res) => {
  const a = await loadScoped(req);
  const addedBy = ['landlord', 'tenant', 'company'].includes(req.body.addedBy) ? req.body.addedBy : 'company';
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Write the condition' });
  a.specialConditions.push({ text, addedBy, addedByUser: req.user._id, landlordOk: addedBy === 'landlord', tenantOk: addedBy === 'tenant' });
  reopen(a, `Special condition added for ${SIDE_LABEL[addedBy]}`, req.user.name);
  await a.save();
  res.json(a);
});

// Staff can record a decision on behalf of a side (e.g. agreed on a call), or remove a condition
r.patch('/:id/conditions/:cid', async (req, res) => {
  const a = await loadScoped(req);
  const c = a.specialConditions.id(req.params.cid);
  if (!c) return res.status(404).json({ error: 'Condition not found' });
  if (req.body.status === 'accepted') { c.landlordOk = true; c.tenantOk = true; c.status = 'accepted'; c.note = `Accepted by both sides, recorded by ${req.user.name}`; }
  else if (req.body.status === 'rejected') { c.status = 'rejected'; c.note = `Rejected, recorded by ${req.user.name}`; }
  else if (req.body.status === 'remove') c.deleteOne();
  a.history.push({ text: `Special condition ${req.body.status}`, by: req.user.name });
  refreshStatus(a);
  await a.save();
  res.json(a);
});

// Send private review links to both sides (email + WhatsApp)
r.post('/:id/send-review', async (req, res) => {
  const a = await loadScoped(req);
  const settings = await getSettings();
  if (a.status === 'draft') a.status = 'in_review';
  const out = {};
  for (const side of ['landlord', 'tenant']) {
    const party = a[side] || {};
    const link = `${site()}/agreement/${a[side + 'Token']}`;
    const msg = `Hello ${party.name || ''}, please review the draft rent agreement ${a.number} prepared by ${settings.companyName}. You can add any specific conditions and confirm when you agree: ${link}`;
    const email = party.email ? await sendEmail({ to: party.email, subject: `Review your rent agreement ${a.number} - ${settings.companyName}`, text: msg }) : { sent: false, reason: 'No email' };
    out[side] = { link, email, whatsapp: party.mobile ? whatsappLink(party.mobile, msg) : null };
  }
  a.history.push({ text: 'Review links sent', by: req.user.name });
  await a.save();
  res.json(out);
});

r.get('/:id/agreement.docx', async (req, res) => sendDocx(await loadScoped(req), res));

r.get('/:id/police-letter.docx', async (req, res) => {
  const a = await loadScoped(req);
  const [property, settings] = await Promise.all([Property.findById(a.property), getSettings()]);
  const ids = await Document.find({ lead: a.lead, status: 'verified', docType: { $in: ['aadhaar', 'pan', 'passport', 'voter_id', 'driving_licence'] } });
  const idProofs = ids.map((d) => `${DOC_TYPES[d.docType].label}${d.docNumberLast4 ? ' (ending ' + d.docNumberLast4 + ')' : ''}`).join(', ');
  const buf = await policeLetterDocx({ agreement: a, property, settings, idProofs });
  res.set('Content-Disposition', `attachment; filename="Police-Verification-${a.number}.docx"`).type('application/vnd.openxmlformats-officedocument.wordprocessingml.document').send(buf);
});

// Executed on stamp paper and signed by both: mark the lead's agreement as signed
r.post('/:id/signed', async (req, res) => {
  const a = await loadScoped(req);
  if (a.status !== 'agreed') return res.status(400).json({ error: 'Both sides must agree to the final draft first' });
  const [lead, prop] = await Promise.all([Lead.findById(a.lead, 'kycStatus'), Property.findById(a.property, 'ownerDocsStatus')]);
  const missing = [lead?.kycStatus !== 'verified' && 'tenant KYC', prop?.ownerDocsStatus !== 'verified' && 'owner documents'].filter(Boolean);
  if (missing.length && !req.body?.override) return res.status(409).json({ error: `Not verified yet: ${missing.join(' and ')}. Verify them first, or confirm to continue anyway.`, needsOverride: true });
  if (missing.length) a.history.push({ text: `Signed without verified ${missing.join(' and ')}`, by: req.user.name });
  a.status = 'signed';
  a.signedAt = new Date();
  a.history.push({ text: 'Marked as signed', by: req.user.name });
  await a.save();
  await Lead.updateOne({ _id: a.lead }, { agreementSigned: true, $push: { activity: { type: 'note', text: `Agreement ${a.number} signed`, by: req.user._id } } });
  res.json(a);
});

r.post('/:id/cancel', async (req, res) => {
  const a = await loadScoped(req);
  a.status = 'cancelled';
  a.history.push({ text: 'Cancelled', by: req.user.name });
  await a.save();
  res.json(a);
});

export default r;
