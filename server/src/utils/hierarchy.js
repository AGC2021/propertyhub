import User from '../models/User.js';

// Returns ids of the user plus everyone below them in the reporting tree (any depth).
export async function teamIds(user) {
  const ids = [user._id];
  let frontier = [user._id];
  while (frontier.length) {
    const children = await User.find({ reportsTo: { $in: frontier } }, '_id').lean();
    frontier = children.map((c) => c._id).filter((id) => !ids.some((x) => x.equals(id)));
    ids.push(...frontier);
  }
  return ids;
}

// Mongo filter limiting records (properties / leads) to what this user may see.
export async function scopeFilter(user) {
  if (user.role === 'superadmin') return {};
  if (user.role === 'owner') return { 'owner.user': user._id };
  const ids = await teamIds(user);
  if (user.role === 'partner') return { $or: [{ partner: { $in: ids } }, { createdBy: { $in: ids } }] };
  return { $or: [{ assignedTo: { $in: ids } }, { createdBy: { $in: ids } }] };
}
