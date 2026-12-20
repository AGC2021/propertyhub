import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import Document, { DOC_TYPES, REQUIRED_GROUPS, kycSummary } from '../models/Document.js';
import Lead from '../models/Lead.js';
import Property from '../models/Property.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { scopeFilter } from '../utils/hierarchy.js';
import { sendEmail, whatsappLink } from '../utils/notify.js';
import { getSettings } from './leads.js';

const r = Router();

// KYC files are kept OUTSIDE the public uploads folder and are only served to authorised staff.
export const PRIVATE_DIR = path.resolve(process.env.PRIVATE_UPLOAD_DIR || 'private_uploads');
fs.mkdirSync(PRIVATE_DIR, { recursive: true });
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const upload = multer({
  storage: multer.diskStorage({
    destination: PRIVATE_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + (path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '')),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, ALLOWED.includes(file.mimetype)),
});
const MAX_LINK_UPLOADS = 30;
const staff = requireRole('superadmin', 'manager', 'employee', 'partner');
const STAFF_ROLES = ['superadmin', 'manager', 'employee', 'partner'];

const last4 = (v) => (v ? String(v).replace(/\s/g, '').slice(-4) : undefined);
const removeFile = (doc) => doc?.file?.storedAs && fs.promises.unlink(path.join(PRIVATE_DIR, path.basename(doc.file.storedAs))).catch(() => {});

async function refresh({ lead, property }) {
  if (lead) {
    const docs = await Document.find({ lead });
    await Lead.updateOne({ _id: lead }, { kycStatus: kycSummary(docs, 'renter').status });
  }
  if (property) {
    const docs = await Document.find({ property, party: 'owner' });
    await Property.updateOne({ _id: property }, { ownerDocsStatus: kycSummary(docs, 'owner').status });
  }
}

const publicDoc = (d) => ({ _id: d._id, docType: d.docType, label: DOC_TYPES[d.docType]?.label, status: d.status, rejectReason: d.rejectReason, docNumberLast4: d.docNumberLast4, note: d.note, fileName: d.file?.name, createdAt: d.createdAt, uploadedVia: d.uploadedVia, verifiedAt: d.verifiedAt });

// Checks the user may see the lead / property the document belongs to
async function allowedTarget(user, { lead, property }) {
  if (lead) {
    if (!STAFF_ROLES.includes(user.role)) return null;
    return Lead.findOne({ _id: lead, ...(await scopeFilter(user)) });
  }
  if (property) return Property.findOne({ _id: property, ...(await scopeFilter(user)) });
  return null;
}

async function loadDoc(req) {
  const d = await Document.findById(req.params.id);
  if (!d || !(await allowedTarget(req.user, { lead: d.lead, property: d.lead ? undefined : d.property }))) throw Object.assign(new Error('Document not found'), { status: 404 });
  return d;
}

// ---------- Private upload link (no login) ----------
async function byToken(token) {
  if (!token || token.length < 20) throw Object.assign(new Error('This link is invalid'), { status: 404 });
  const lead = await Lead.findOne({ kycToken: token });
  if (lead) return { party: 'renter', lead, name: lead.name, property: lead.property ? await Property.findById(lead.property, 'title code') : null };
  const property = await Property.findOne({ ownerDocsToken: token });
  if (property) return { party: 'owner', property, name: property.owner?.name };
  throw Object.assign(new Error('This link is invalid or has expired'), { status: 404 });
}

r.get('/types', (_req, res) => res.json({ types: DOC_TYPES, required: REQUIRED_GROUPS }));

r.get('/upload/:token', async (req, res) => {
  const t = await byToken(req.params.token);
  const filter = t.party === 'renter' ? { lead: t.lead._id } : { property: t.property._id, party: 'owner' };
  const docs = await Document.find(filter).sort({ createdAt: -1 });
  const settings = await getSettings();
  res.json({
    party: t.party,
    name: t.name,
    propertyTitle: t.property?.title,
    companyName: settings.companyName,
    summary: kycSummary(docs, t.party),
    documents: docs.map(publicDoc),
    types: Object.fromEntries(Object.entries(DOC_TYPES).filter(([, v]) => (t.party === 'owner' ? !['photo', 'employment'].includes(v.group) : !['ownership', 'property_bill'].includes(v.group)))),
  });
});

r.post('/upload/:token', upload.single('file'), async (req, res) => {
  const t = await byToken(req.params.token).catch((e) => { if (req.file) fs.promises.unlink(req.file.path).catch(() => {}); throw e; });
  if (!req.file) return res.status(400).json({ error: 'Choose a photo or PDF under 10 MB' });
  if (!DOC_TYPES[req.body.docType]) { fs.promises.unlink(req.file.path).catch(() => {}); return res.status(400).json({ error: 'Choose the document type' }); }
  const filter = t.party === 'renter' ? { lead: t.lead._id } : { property: t.property._id, party: 'owner' };
  if ((await Document.countDocuments(filter)) >= MAX_LINK_UPLOADS) { fs.promises.unlink(req.file.path).catch(() => {}); return res.status(400).json({ error: 'Upload limit reached. Please contact us.' }); }
  await Document.create({
    party: t.party, partyName: t.name, lead: t.lead?._id, property: t.party === 'renter' ? t.lead.property : t.property._id,
    docType: req.body.docType, docNumberLast4: last4(req.body.docNumber), note: String(req.body.note || '').slice(0, 300),
    file: { name: path.basename(req.file.originalname).slice(0, 120), storedAs: req.file.filename, mime: req.file.mimetype, size: req.file.size },
    uploadedVia: 'link',
  });
  await refresh(t.party === 'renter' ? { lead: t.lead._id } : { property: t.property._id });
  res.status(201).json({ ok: true });
});

// ---------- Staff / owner ----------
r.use(requireAuth, requireRole('superadmin', 'manager', 'employee', 'partner', 'owner'));

// Documents for one lead (renter) or one property (owner), with KYC summary
r.get('/', async (req, res) => {
  const { lead, property } = req.query;
  const target = await allowedTarget(req.user, { lead, property: lead ? undefined : property });
  if (!target) return res.status(404).json({ error: 'Not found' });
  const party = lead ? 'renter' : 'owner';
  const docs = await Document.find(lead ? { lead } : { property, party: 'owner' }).populate('verifiedBy', 'name').sort({ createdAt: -1 });
  const token = lead ? target.kycToken : target.ownerDocsToken;
  res.json({ party, summary: kycSummary(docs, party), documents: docs, uploadLink: token ? `${process.env.PUBLIC_SITE_URL || ''}/documents/${token}` : null });
});

// Verification queue: pending documents in the user's scope
r.get('/queue', staff, async (req, res) => {
  const scope = await scopeFilter(req.user);
  const [leads, props] = await Promise.all([Lead.find(scope, '_id'), Property.find(scope, '_id')]);
  const docs = await Document.find({ status: req.query.status || 'pending', $or: [{ lead: { $in: leads.map((l) => l._id) } }, { property: { $in: props.map((p) => p._id) }, party: 'owner' }] })
    .populate('lead', 'name phone').populate('property', 'code title').sort({ createdAt: 1 }).limit(300);
  res.json(docs);
});

r.post('/', upload.single('file'), async (req, res) => {
  const cleanup = () => req.file && fs.promises.unlink(req.file.path).catch(() => {});
  const { lead, property, docType } = req.body;
  const target = await allowedTarget(req.user, { lead, property: lead ? undefined : property });
  if (!target) { cleanup(); return res.status(404).json({ error: 'Not found' }); }
  if (!req.file) return res.status(400).json({ error: 'Choose a photo or PDF under 10 MB' });
  if (!DOC_TYPES[docType]) { cleanup(); return res.status(400).json({ error: 'Choose the document type' }); }
  const party = lead ? 'renter' : 'owner';
  const d = await Document.create({
    party, partyName: lead ? target.name : target.owner?.name, lead: lead || undefined, property: lead ? target.property : target._id,
    docType, docNumberLast4: last4(req.body.docNumber), note: String(req.body.note || '').slice(0, 300),
    file: { name: path.basename(req.file.originalname).slice(0, 120), storedAs: req.file.filename, mime: req.file.mimetype, size: req.file.size },
    uploadedBy: req.user._id, uploadedVia: 'staff',
  });
  await refresh(lead ? { lead } : { property: target._id });
  res.status(201).json(d);
});

r.get('/:id/file', async (req, res) => {
  const d = await loadDoc(req);
  const file = path.join(PRIVATE_DIR, path.basename(d.file.storedAs));
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'File missing' });
  res.set('Cache-Control', 'private, no-store').set('Content-Disposition', `inline; filename="${encodeURIComponent(d.file.name || 'document')}"`).type(d.file.mime).sendFile(file);
});

r.patch('/:id', staff, async (req, res) => {
  const d = await loadDoc(req);
  const { status, rejectReason } = req.body;
  if (!['verified', 'rejected', 'pending'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  if (status === 'rejected' && !rejectReason) return res.status(400).json({ error: 'Give a reason so the person knows what to fix' });
  d.status = status;
  d.rejectReason = status === 'rejected' ? String(rejectReason).slice(0, 300) : undefined;
  d.verifiedBy = status === 'pending' ? undefined : req.user._id;
  d.verifiedAt = status === 'pending' ? undefined : new Date();
  await d.save();
  await refresh({ lead: d.lead, property: d.party === 'owner' ? d.property : undefined });
  res.json(d);
});

r.delete('/:id', async (req, res) => {
  const d = await loadDoc(req);
  if (req.user.role === 'owner' && d.status === 'verified') return res.status(400).json({ error: 'Verified documents can only be removed by staff' });
  removeFile(d);
  await d.deleteOne();
  await refresh({ lead: d.lead, property: d.party === 'owner' ? d.property : undefined });
  res.json({ ok: true });
});

// Create (or reuse) the private upload link and prepare email / WhatsApp to send it
r.post('/link', staff, async (req, res) => {
  const { lead, property } = req.body;
  const target = await allowedTarget(req.user, { lead, property: lead ? undefined : property });
  if (!target) return res.status(404).json({ error: 'Not found' });
  const key = lead ? 'kycToken' : 'ownerDocsToken';
  if (!target[key] || req.body.regenerate) {
    target[key] = crypto.randomBytes(24).toString('hex');
    await target.save();
  }
  const settings = await getSettings();
  const link = `${process.env.PUBLIC_SITE_URL || ''}/documents/${target[key]}`;
  const name = lead ? target.name : target.owner?.name;
  const phone = lead ? target.phone : target.owner?.phone;
  const email = lead ? target.email : target.owner?.email;
  const what = lead ? 'your KYC documents (ID, address proof, photo and employment proof)' : `the ownership documents for ${target.title}`;
  const msg = `Hello ${name || ''}, please upload ${what} securely using this private link from ${settings.companyName}: ${link}\nYou can take photos with your phone. Only our verification team can see these files.`;
  let mail = { sent: false, reason: 'No email' };
  if (req.body.send && email) mail = await sendEmail({ to: email, subject: `Upload your documents - ${settings.companyName}`, text: msg });
  res.json({ link, email: mail, whatsapp: phone ? whatsappLink(phone, msg) : null });
});

export default r;
