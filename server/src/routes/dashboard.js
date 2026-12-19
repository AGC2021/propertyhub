import { Router } from 'express';
import Lead from '../models/Lead.js';
import Property from '../models/Property.js';
import { requireAuth, requireStaffOrPartner } from '../middleware/auth.js';
import { scopeFilter } from '../utils/hierarchy.js';

const r = Router();
r.use(requireAuth, requireStaffOrPartner);

r.get('/', async (req, res) => {
  const scope = await scopeFilter(req.user);
  const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 90 * 864e5);
  const to = req.query.to ? new Date(req.query.to + 'T23:59:59') : new Date();
  const closedMatch = { ...scope, stage: 'closed', closedAt: { $gte: from, $lte: to } };

  const closureBy = (groupKey, lookupUser = false) => {
    const pipe = [
      { $match: closedMatch },
      { $lookup: { from: 'properties', localField: 'property', foreignField: '_id', as: 'p' } },
      { $unwind: '$p' },
      { $group: { _id: groupKey, closures: { $sum: 1 }, revenue: { $sum: { $ifNull: ['$companyRevenue', 0] } }, dealValue: { $sum: { $ifNull: ['$dealValue', 0] } } } },
      { $sort: { closures: -1 } },
      { $limit: 50 },
    ];
    if (lookupUser) pipe.push({ $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } }, { $addFields: { name: { $arrayElemAt: ['$u.name', 0] }, role: { $arrayElemAt: ['$u.role', 0] } } }, { $project: { u: 0 } });
    return Lead.aggregate(pipe);
  };

  const [funnel, sources, byEmployee, byPartner, byCity, bySector, bySociety, propStatus, propInfo, totals] = await Promise.all([
    Lead.aggregate([{ $match: { ...scope, createdAt: { $gte: from, $lte: to } } }, { $group: { _id: '$stage', count: { $sum: 1 } } }]),
    Lead.aggregate([{ $match: { ...scope, createdAt: { $gte: from, $lte: to } } }, { $group: { _id: '$source', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    closureBy('$closedBy', true).then((rows) => rows.filter((x) => x.role !== 'partner')),
    closureBy('$closedBy', true).then((rows) => rows.filter((x) => x.role === 'partner')),
    closureBy('$p.city'),
    closureBy({ city: '$p.city', sector: '$p.sector' }),
    closureBy({ city: '$p.city', society: '$p.society' }),
    Property.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Property.aggregate([{ $match: scope }, { $group: { _id: '$infoStatus', count: { $sum: 1 } } }]),
    Lead.aggregate([{ $match: closedMatch }, { $group: { _id: null, closures: { $sum: 1 }, revenue: { $sum: { $ifNull: ['$companyRevenue', 0] } } } }]),
  ]);

  res.json({ from, to, funnel, sources, byEmployee, byPartner, byCity, bySector, bySociety, propStatus, propInfo, totals: totals[0] || { closures: 0, revenue: 0 } });
});

export default r;
