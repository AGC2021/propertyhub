import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Property, { STATUSES } from '../models/Property.js';
import { requireAuth, requireRole, requireStaff } from '../middleware/auth.js';
import { scopeFilter, teamIds } from '../utils/hierarchy.js';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { buildTemplate, readSheet, validateRow } from '../utils/propertyImport.js';

const r = Router();
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, Date.now() + '-' + Math.random().toString(36).slice(2, 8) + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB (videos)
  fileFilter: (_req, file, cb) => cb(null, /^(image|video)\//.test(file.mimetype)),
});

const canEdit = requireRole('superadmin', 'manager', 'employee', 'partner', 'owner');
const PUBLIC_FIELDS = '-owner -ownerDocsToken -ownerDocsStatus -keys.holder -keys.contactName -keys.contactPhone -purchasePrice -statusHistory -createdBy -assignedTo -partner -missingFields -remarks';

function buildSearch(q) {
  const f = {};
  ['country', 'state', 'city', 'pincode', 'sector', 'society', 'propertyType', 'bhk', 'furnishing', 'status', 'infoStatus'].forEach((k) => {
    if (q[k]) f[k] = k === 'city' || k === 'society' || k === 'sector' ? new RegExp('^' + String(q[k]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : q[k];
  });
  if (q.purpose) f.purpose = { $in: [q.purpose, 'both'] };
  if (q.minRent || q.maxRent) f.expectedRent = { ...(q.minRent && { $gte: +q.minRent }), ...(q.maxRent && { $lte: +q.maxRent }) };
  if (q.availableBy) {
    f.$or = [{ status: 'available_immediately' }, { status: 'available_from', availableFrom: { $lte: new Date(q.availableBy) } }];
  }
  if (q.q) f.$text = { $search: q.q };
  return f;
}

// ---------- Public website ----------
r.get('/public', async (req, res) => {
  const filter = { ...buildSearch(req.query), published: true, approved: true, status: { $nin: ['closed', 'inactive', 'booked'] } };
  if (req.query.status) filter.status = req.query.status;
  const page = Math.max(1, +req.query.page || 1);
  const [items, total] = await Promise.all([
    Property.find(filter, PUBLIC_FIELDS).sort({ updatedAt: -1 }).skip((page - 1) * 24).limit(24),
    Property.countDocuments(filter),
  ]);
  res.json({ items, total, page });
});

r.get('/public/:code', async (req, res) => {
  const p = await Property.findOne({ code: req.params.code, published: true }, PUBLIC_FIELDS);
  if (!p) return res.status(404).json({ error: 'Property not found' });
  res.json(p);
});

// CSV feed for external portals
r.get('/feed.csv', async (req, res) => {
  const items = await Property.find({ published: true, approved: true, status: { $in: ['available_immediately', 'available_from'] } }).lean();
  const base = process.env.PUBLIC_SITE_URL || '';
  const cols = ['code', 'title', 'propertyType', 'bhk', 'furnishing', 'city', 'state', 'pincode', 'sector', 'society', 'carpetArea', 'expectedRent', 'securityDeposit', 'expectedSaleRate', 'status', 'availableFrom', 'url'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [cols.join(',')].concat(items.map((p) => cols.map((c) => esc(c === 'url' ? `${base}/p/${p.code}?src=portal` : c === 'availableFrom' && p[c] ? p[c].toISOString().slice(0, 10) : p[c])).join(',')));
  res.type('text/csv').send(lines.join('\n'));
});

// ---------- Bulk import (Excel / CSV) ----------
const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, /\.(xlsx|csv)$/i.test(file.originalname)),
});
const importer = requireRole('superadmin', 'manager', 'employee', 'partner');
const dupKey = (p) => [p.city, p.society, p.towerBlock, p.unitNumber].map((x) => String(x || '').trim().toLowerCase()).join('|');

r.get('/import-template.xlsx', requireAuth, importer, async (_req, res) => {
  const buf = await buildTemplate();
  res.set('Content-Disposition', 'attachment; filename="property-import-template.xlsx"').type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(Buffer.from(buf));
});

// dryRun=1 checks every row and saves nothing; without it, valid rows are created
r.post('/import', requireAuth, importer, importUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Upload the filled template (.xlsx or .csv, max 5 MB)' });
  const dryRun = req.query.dryRun === '1' || req.query.dryRun === 'true';
  const { rows, unknownColumns } = await readSheet(req.file.buffer, req.file.originalname);
  if (!rows.length) return res.status(400).json({ error: 'No property rows found in the file' });
  if (rows.length > 1000) return res.status(400).json({ error: `The file has ${rows.length} rows. Please split it into files of up to 1000 rows.` });

  const role = req.user.role;
  const isManager = ['superadmin', 'manager'].includes(role);
  // Staff the importer may assign properties to
  const team = role === 'superadmin' ? null : await teamIds(req.user);
  const staffByEmail = Object.fromEntries((await User.find({ role: { $in: ['superadmin', 'manager', 'employee'] }, active: true, ...(team ? { _id: { $in: team } } : {}) }, 'email')).map((u) => [u.email, u._id]));
  // Existing properties for duplicate detection (only rows that name a unit)
  const cities = [...new Set(rows.map((x) => String(x.raw.city || '').trim()).filter(Boolean))];
  const existing = new Set((await Property.find({ city: { $in: cities.map((c) => new RegExp('^' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i')) }, status: { $ne: 'inactive' } }, 'city society towerBlock unitNumber').lean()).filter((p) => p.unitNumber).map(dupKey));
  const seen = new Set();

  const results = [];
  for (const { rowNumber, raw } of rows) {
    const { data, extras, errors, warnings } = validateRow(raw);
    if (data.unitNumber) {
      const k = dupKey(data);
      if (existing.has(k)) errors.push('Duplicate: this unit is already listed');
      else if (seen.has(k)) errors.push('Duplicate of an earlier row in this file');
      seen.add(k);
    }
    let assignedTo;
    if (extras.assignedEmail) {
      assignedTo = staffByEmail[String(extras.assignedEmail).toLowerCase()];
      if (!assignedTo) errors.push(`Assigned to: no active staff member ${extras.assignedEmail} in your team`);
    }
    results.push({ rowNumber, data, extras, assignedTo, errors, warnings, title: data.title || [data.bhk !== 'NA' && data.bhk, data.propertyType, data.society || data.sector, data.city].filter(Boolean).join(' ') });
  }

  const valid = results.filter((x) => !x.errors.length);
  const summary = { total: results.length, valid: valid.length, invalid: results.length - valid.length, unknownColumns };
  const view = (x) => ({ rowNumber: x.rowNumber, title: x.title, owner: x.data.owner?.name, errors: x.errors, warnings: x.warnings });
  if (dryRun) return res.json({ dryRun: true, summary, rows: results.map(view) });

  const created = [];
  const logins = [];
  for (const x of valid) {
    try {
      const p = new Property({
        ...x.data,
        createdBy: req.user._id,
        source: role === 'partner' ? 'partner' : role === 'superadmin' ? 'admin' : 'employee',
        partner: role === 'partner' ? req.user._id : undefined,
        assignedTo: x.assignedTo || (role === 'partner' ? undefined : req.user._id),
        approved: isManager,
        published: role === 'partner' ? false : !!x.data.published,
      });
      const email = x.data.owner?.email?.toLowerCase();
      if (email) {
        let owner = await User.findOne({ email });
        if (owner && owner.role !== 'owner') owner = null; // never attach staff accounts as owners
        if (!owner && x.extras.createLogin && !(await User.exists({ email }))) {
          const password = crypto.randomBytes(5).toString('hex');
          owner = await User.create({ name: x.data.owner.name, email, phone: x.data.owner.phone, role: 'owner', passwordHash: await bcrypt.hash(password, 10) });
          logins.push({ name: owner.name, email, password });
        }
        if (owner) p.owner.user = owner._id;
      }
      p.statusHistory.push({ status: p.status, availableFrom: p.availableFrom, note: 'Bulk import', by: req.user._id });
      await p.save();
      created.push({ rowNumber: x.rowNumber, _id: p._id, code: p.code, title: p.title, infoStatus: p.infoStatus });
    } catch (e) {
      x.errors.push('Could not save: ' + e.message);
    }
  }
  res.status(201).json({
    dryRun: false,
    summary: { ...summary, created: created.length },
    created,
    ownerLogins: logins, // temporary passwords, shown once
    rows: results.filter((x) => x.errors.length).map(view),
  });
});

// ---------- Internal ----------
r.get('/', requireAuth, canEdit, async (req, res) => {
  const filter = { ...buildSearch(req.query), ...(await scopeFilter(req.user)) };
  if (req.query.published) filter.published = req.query.published === 'true';
  if (req.query.approved) filter.approved = req.query.approved === 'true';
  const items = await Property.find(filter).populate('assignedTo partner createdBy', 'name role').sort({ updatedAt: -1 }).limit(500);
  res.json(items);
});

async function loadScoped(req, res) {
  const p = await Property.findOne({ _id: req.params.id, ...(await scopeFilter(req.user)) });
  if (!p) res.status(404).json({ error: 'Property not found' });
  return p;
}

r.get('/:id', requireAuth, canEdit, async (req, res) => {
  const p = await loadScoped(req, res);
  if (p) res.json(await p.populate('assignedTo partner createdBy statusHistory.by', 'name role'));
});

const PROTECTED = ['_id', 'code', 'createdBy', 'statusHistory', 'infoStatus', 'missingFields', 'media', 'ratingAvg', 'ownerProposalSentAt', 'ownerDocsStatus', 'ownerDocsToken', 'createdAt', 'updatedAt'];
function clean(body, user) {
  const b = { ...body };
  PROTECTED.forEach((k) => delete b[k]);
  if (!['superadmin', 'manager'].includes(user.role)) { delete b.approved; delete b.verified; }
  if (!['superadmin', 'manager', 'employee'].includes(user.role)) {
    delete b.published; delete b.status; delete b.assignedTo;
  }
  return b;
}

r.post('/', requireAuth, canEdit, async (req, res) => {
  const data = clean(req.body, req.user);
  const role = req.user.role;
  const p = new Property({
    ...data,
    createdBy: req.user._id,
    source: role === 'partner' ? 'partner' : role === 'owner' ? 'owner' : role === 'superadmin' ? 'admin' : 'employee',
    partner: role === 'partner' ? req.user._id : data.partner,
    assignedTo: data.assignedTo || (['employee', 'manager'].includes(role) ? req.user._id : undefined),
    approved: ['superadmin', 'manager'].includes(role) ? data.approved ?? true : false,
  });
  if (role === 'owner') p.owner = { ...(p.owner?.toObject?.() || {}), user: req.user._id, name: p.owner?.name || req.user.name, phone: p.owner?.phone || req.user.phone, email: p.owner?.email || req.user.email };
  p.statusHistory.push({ status: p.status, availableFrom: p.availableFrom, note: 'Listed', by: req.user._id });
  await p.save();
  res.status(201).json(p);
});

r.put('/:id', requireAuth, canEdit, async (req, res) => {
  const p = await loadScoped(req, res);
  if (!p) return;
  const data = clean(req.body, req.user);
  const statusChanged = data.status && data.status !== p.status;
  p.set(data);
  if (statusChanged) p.statusHistory.push({ status: p.status, availableFrom: p.availableFrom, note: req.body.statusNote, by: req.user._id });
  await p.save();
  res.json(p);
});

// Quick status change by company staff
r.patch('/:id/status', requireAuth, requireStaff, async (req, res) => {
  const { status, availableFrom, note } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const p = await loadScoped(req, res);
  if (!p) return;
  p.status = status;
  p.availableFrom = status === 'available_from' ? availableFrom : undefined;
  p.statusHistory.push({ status, availableFrom: p.availableFrom, note, by: req.user._id });
  await p.save();
  res.json(p);
});

r.post('/:id/media', requireAuth, canEdit, upload.array('files', 20), async (req, res) => {
  const p = await loadScoped(req, res);
  if (!p) return;
  (req.files || []).forEach((f) => p.media.push({ url: '/uploads/' + f.filename, kind: f.mimetype.startsWith('video') ? 'video' : 'image' }));
  await p.save();
  res.json(p);
});

r.delete('/:id/media/:mediaId', requireAuth, canEdit, async (req, res) => {
  const p = await loadScoped(req, res);
  if (!p) return;
  const m = p.media.id(req.params.mediaId);
  if (m) {
    fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(m.url))).catch(() => {});
    m.deleteOne();
    await p.save();
  }
  res.json(p);
});

r.delete('/:id', requireAuth, requireRole('superadmin', 'manager'), async (req, res) => {
  const p = await loadScoped(req, res);
  if (!p) return;
  p.status = 'inactive';
  p.published = false;
  p.statusHistory.push({ status: 'inactive', note: 'Removed', by: req.user._id });
  await p.save();
  res.json({ ok: true });
});

export default r;
