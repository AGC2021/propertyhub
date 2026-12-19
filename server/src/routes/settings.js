import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getSettings } from './leads.js';
import { DEFAULT_AGREEMENT } from '../utils/agreementTemplate.js';

const r = Router();
r.get('/public', async (_req, res) => {
  const s = await getSettings();
  res.json({ ownerPlans: { options: s.ownerProposal?.options, comparison: s.ownerProposal?.comparison, note: s.ownerProposal?.note }, companyAddress: s.companyAddress, contacts: s.ownerProposal?.contacts, tagline: s.ownerProposal?.tagline, logoUrl: s.logoUrl, website: s.website, companyName: s.companyName, companyPhone: s.companyPhone, companyEmail: s.companyEmail, whatsappNumber: s.whatsappNumber });
});
r.get('/', requireAuth, requireRole('superadmin', 'manager'), async (_req, res) => res.json(await getSettings()));
r.get('/agreement-template', requireAuth, requireRole('superadmin', 'manager'), async (_req, res) => {
  const s = await getSettings();
  res.json({ template: s.agreementTemplate?.sections?.length ? s.agreementTemplate : DEFAULT_AGREEMENT, isDefault: !s.agreementTemplate?.sections?.length, default: DEFAULT_AGREEMENT });
});
r.put('/', requireAuth, requireRole('superadmin'), async (req, res) => {
  const s = await getSettings();
  if (req.body.agreementTemplate === null) { s.agreementTemplate = undefined; s.markModified('agreementTemplate'); }
  ['companyName', 'companyPhone', 'companyEmail', 'companyAddress', 'whatsappNumber', 'website', 'brokerageRule', 'proposalTerms', 'ownerProposal', 'renterProposal', 'agreementTemplate'].forEach((k) => req.body[k] !== undefined && req.body[k] !== null && (s[k] = req.body[k]));
  s.markModified('agreementTemplate');
  await s.save();
  res.json(s);
});

const logoUpload = multer({
  storage: multer.diskStorage({
    destination: path.resolve(process.env.UPLOAD_DIR || 'uploads'),
    filename: (_req, file, cb) => cb(null, 'logo-' + Date.now() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ['image/png', 'image/jpeg'].includes(file.mimetype)),
});
r.post('/logo', requireAuth, requireRole('superadmin'), logoUpload.single('logo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Upload a PNG or JPG logo under 2 MB' });
  const s = await getSettings();
  s.logoUrl = '/uploads/' + req.file.filename;
  await s.save();
  res.json(s);
});

export default r;
