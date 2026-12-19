// Creates demo users and sample properties. Run: npm run seed
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Property from './models/Property.js';
import Setting from './models/Setting.js';

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/propertyhub');
const hash = await bcrypt.hash('Demo@123', 10);
const mk = async (data) =>
  (await User.findOne({ email: data.email })) || User.create({ ...data, passwordHash: hash });

const admin = await mk({ name: 'Company Admin', email: 'admin@demo.in', role: 'superadmin', designation: 'Director' });
const manager = await mk({ name: 'Area Manager Noida', email: 'manager@demo.in', role: 'manager', designation: 'Area Manager', reportsTo: admin._id, areas: ['Noida'] });
const tele = await mk({ name: 'Priya Telecaller', email: 'telecaller@demo.in', role: 'employee', designation: 'Telecaller', reportsTo: manager._id });
const field = await mk({ name: 'Amit Field Exec', email: 'field@demo.in', role: 'employee', designation: 'Field Executive', reportsTo: manager._id });
const partner = await mk({ name: 'Sharma Realty', email: 'partner@demo.in', role: 'partner', reportsTo: manager._id, partnerInfo: { companyName: 'Sharma Realty', commissionType: 'percent', commissionValue: 50 } });
await mk({ name: 'Demo Owner', email: 'owner@demo.in', role: 'owner', phone: '9800000001' });
await Setting.findOneAndUpdate({ key: 'company' }, { $setOnInsert: { key: 'company' } }, { upsert: true });

if (!(await Property.countDocuments())) {
  const base = { country: 'India', state: 'Uttar Pradesh', city: 'Noida', published: true, approved: true, keys: { holder: 'company', advanceNoticeHours: 4, availability: 'Daily 10am-7pm' } };
  const samples = [
    { sector: 'Sector 62', pincode: '201309', society: 'Green Heights', towerBlock: 'B', floor: '7', bhk: '2BHK', furnishing: 'semi_furnished', bathrooms: 2, carpetArea: 1050, expectedRent: 24000, securityDeposit: 48000, leasePeriodMonths: 11, accessories: [{ name: 'Geyser', quantity: 2 }, { name: 'AC', quantity: 1, remarks: '1.5 ton split' }], assignedTo: field._id, verified: true },
    { sector: 'Sector 137', pincode: '201305', society: 'Lotus Residency', towerBlock: 'D', floor: '12', bhk: '3BHK', furnishing: 'fully_furnished', bathrooms: 3, carpetArea: 1450, expectedRent: 38000, securityDeposit: 76000, leasePeriodMonths: 11, status: 'available_from', availableFrom: new Date(Date.now() + 20 * 864e5), accessories: [{ name: 'Geyser', quantity: 3 }, { name: 'AC', quantity: 3 }, { name: 'Fridge', quantity: 1 }, { name: 'Bed', quantity: 3, remarks: 'Queen size' }], assignedTo: tele._id },
    { sector: 'Sector 150', pincode: '201310', society: 'Palm Villas', propertyType: 'villa', bhk: '4BHK', furnishing: 'unfurnished', bathrooms: 4, carpetArea: 3200, purpose: 'both', expectedRent: 95000, securityDeposit: 285000, expectedSaleRate: 32000000, partner: partner._id, source: 'partner' },
    { sector: 'Sector 168', pincode: '201305', society: 'Open plots', propertyType: 'plot', carpetArea: 2000, areaUnit: 'sqft', purpose: 'sell', expectedSaleRate: 14000000, status: 'available_immediately' },
  ];
  for (const s of samples) {
    const p = new Property({ ...base, ...s, owner: { name: 'Sample Owner', phone: '9800000001', email: 'owner@demo.in', permanentAddress: 'Delhi' }, createdBy: admin._id });
    p.statusHistory.push({ status: p.status, note: 'Seeded', by: admin._id });
    await p.save();
  }
}
console.log('Seed done. All demo users use password Demo@123: admin@demo.in, manager@demo.in, telecaller@demo.in, field@demo.in, partner@demo.in, owner@demo.in');
await mongoose.disconnect();
