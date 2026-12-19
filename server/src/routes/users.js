import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User, { ROLE_LEVEL } from '../models/User.js';
import { requireRole } from '../middleware/auth.js';
import { teamIds } from '../utils/hierarchy.js';

const r = Router();
const managers = requireRole('superadmin', 'manager', 'partner');

// Which roles a given user may create
function creatableRoles(role) {
  if (role === 'superadmin') return ['superadmin', 'manager', 'employee', 'partner', 'owner', 'renter'];
  if (role === 'manager') return ['employee', 'partner', 'owner', 'renter'];
  if (role === 'partner') return ['partner']; // sub-agents
  return [];
}

r.get('/', managers, async (req, res) => {
  const filter = {};
  if (req.user.role !== 'superadmin') filter._id = { $in: await teamIds(req.user) };
  if (req.query.role) filter.role = req.query.role;
  const users = await User.find(filter).populate('reportsTo', 'name role').sort({ role: 1, name: 1 });
  res.json(users);
});

// Hierarchy tree for the org chart
r.get('/tree', managers, async (req, res) => {
  const all = await User.find({ role: { $in: ['superadmin', 'manager', 'employee', 'partner'] } }, 'name role designation reportsTo active').lean();
  const byParent = {};
  all.forEach((u) => {
    const k = u.reportsTo ? String(u.reportsTo) : 'root';
    (byParent[k] ||= []).push(u);
  });
  const build = (u) => ({ ...u, children: (byParent[String(u._id)] || []).map(build) });
  const roots = req.user.role === 'superadmin' ? byParent.root || [] : all.filter((u) => u._id.equals(req.user._id));
  res.json(roots.map(build));
});

r.post('/', managers, async (req, res) => {
  const { name, email, phone, password, role, designation, reportsTo, areas, partnerInfo } = req.body;
  if (!creatableRoles(req.user.role).includes(role)) return res.status(403).json({ error: `You cannot create a ${role}` });
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (await User.exists({ email: String(email).toLowerCase() })) return res.status(409).json({ error: 'Email already registered' });
  let parent = reportsTo || req.user._id;
  if (req.user.role !== 'superadmin') {
    const team = await teamIds(req.user);
    if (!team.some((id) => id.equals(parent))) parent = req.user._id;
  }
  const user = await User.create({
    name, email, phone, role, designation, areas, partnerInfo,
    reportsTo: role === 'superadmin' ? undefined : parent,
    passwordHash: await bcrypt.hash(password, 10),
  });
  res.status(201).json(user);
});

r.patch('/:id', managers, async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (req.user.role !== 'superadmin') {
    const team = await teamIds(req.user);
    if (!team.some((id) => id.equals(target._id)) || ROLE_LEVEL[target.role] <= ROLE_LEVEL[req.user.role]) {
      return res.status(403).json({ error: 'Not allowed' });
    }
  }
  const allowed = ['name', 'phone', 'designation', 'reportsTo', 'areas', 'active', 'partnerInfo'];
  if (req.user.role === 'superadmin') allowed.push('role');
  allowed.forEach((k) => req.body[k] !== undefined && (target[k] = req.body[k]));
  if (req.body.password) target.passwordHash = await bcrypt.hash(req.body.password, 10);
  await target.save();
  res.json(target);
});

export default r;
