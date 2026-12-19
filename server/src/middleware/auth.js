import jwt from 'jsonwebtoken';
import User, { STAFF_ROLES } from '../models/User.js';

export async function authOptional(req, _res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (token) {
    try {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (user && user.active) req.user = user;
    } catch {
      /* invalid token: treat as anonymous */
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in' });
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Please log in' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed for your role' });
  next();
};

export const requireStaff = requireRole(...STAFF_ROLES);
export const requireStaffOrPartner = requireRole(...STAFF_ROLES, 'partner');
