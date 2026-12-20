// Bulk property import: Excel template, parsing and row validation.
import ExcelJS from 'exceljs';
import { BHK, FURNISHING, KEY_HOLDERS, PROPERTY_TYPES, PURPOSES, STATUSES } from '../models/Property.js';

const YES = ['yes', 'y', 'true', '1'];
const NO = ['no', 'n', 'false', '0'];
const label = (s) => s.replace(/_/g, ' ');

// key: path on the Property (or special), header shown in Excel, type, allowed values
export const COLUMNS = [
  { key: 'propertyType', header: 'Property type', type: 'enum', options: PROPERTY_TYPES, required: true, example: 'flat' },
  { key: 'bhk', header: 'BHK', type: 'enum', options: BHK, example: '2BHK', help: '1BHK to 5BHK, or NA for plots' },
  { key: 'furnishing', header: 'Furnishing', type: 'enum', options: FURNISHING, example: 'semi furnished' },
  { key: 'country', header: 'Country', type: 'text', example: 'India' },
  { key: 'state', header: 'State', type: 'text', required: true, example: 'Uttar Pradesh' },
  { key: 'city', header: 'City', type: 'text', required: true, example: 'Noida' },
  { key: 'pincode', header: 'Pincode', type: 'text', example: '201309' },
  { key: 'sector', header: 'Sector / area', type: 'text', example: 'Sector 62' },
  { key: 'society', header: 'Society', type: 'text', example: 'Green Heights' },
  { key: 'towerBlock', header: 'Tower / block', type: 'text', example: 'B' },
  { key: 'floor', header: 'Floor', type: 'text', example: '7' },
  { key: 'totalFloors', header: 'Total floors', type: 'number', example: 18 },
  { key: 'unitNumber', header: 'Flat / unit no.', type: 'text', example: 'B-704' },
  { key: 'propertyAddress', header: 'Full address', type: 'text', example: '' },
  { key: 'bathrooms', header: 'Bathrooms', type: 'number', example: 2 },
  { key: 'toilets', header: 'Toilets', type: 'number', example: 2 },
  { key: 'balconies', header: 'Balconies', type: 'number', example: 1 },
  { key: 'parking', header: 'Parking', type: 'text', example: '1 covered' },
  { key: 'carpetArea', header: 'Carpet area', type: 'number', example: 1050 },
  { key: 'superArea', header: 'Super area', type: 'number', example: 1300 },
  { key: 'areaUnit', header: 'Area unit', type: 'enum', options: ['sqft', 'sqyd', 'sqm'], example: 'sqft' },
  { key: 'accessories', header: 'Accessories', type: 'accessories', example: 'AC:2:1.5 ton split; Geyser:2; Fridge', help: 'Item:quantity:remarks, separated by ;' },
  { key: 'purpose', header: 'Purpose', type: 'enum', options: PURPOSES, example: 'lease', help: 'lease, sell or both' },
  { key: 'expectedRent', header: 'Expected rent (₹/month)', type: 'number', example: 24000 },
  { key: 'maintenance', header: 'Maintenance (₹/month)', type: 'number', example: 2500 },
  { key: 'securityDeposit', header: 'Security deposit (₹)', type: 'number', example: 48000 },
  { key: 'leasePeriodMonths', header: 'Lease period (months)', type: 'number', example: 11 },
  { key: 'lockInMonths', header: 'Lock-in (months)', type: 'number', example: 6 },
  { key: 'purchasePrice', header: 'Bought at (₹)', type: 'number', example: '' },
  { key: 'expectedSaleRate', header: 'Expected sale rate (₹)', type: 'number', example: '' },
  { key: 'negotiable', header: 'Negotiable', type: 'bool', example: 'yes' },
  { key: 'registered', header: 'Registered', type: 'bool', example: 'yes' },
  { key: 'possessionDate', header: 'Possession date', type: 'date', example: '', help: 'DD/MM/YYYY' },
  { key: 'status', header: 'Status', type: 'enum', options: STATUSES.filter((s) => !['closed', 'inactive'].includes(s)), example: 'available immediately' },
  { key: 'availableFrom', header: 'Available from', type: 'date', example: '', help: 'DD/MM/YYYY, needed when status is available from' },
  { key: 'keys.holder', header: 'Key holder', type: 'enum', options: KEY_HOLDERS, example: 'owner' },
  { key: 'keys.contactName', header: 'Key contact name', type: 'text', example: '' },
  { key: 'keys.contactPhone', header: 'Key contact phone', type: 'text', example: '' },
  { key: 'keys.availability', header: 'Visit hours', type: 'text', example: 'Mon-Sat 10am-6pm' },
  { key: 'keys.advanceNoticeHours', header: 'Advance notice (hours)', type: 'number', example: 24 },
  { key: 'owner.name', header: 'Owner name', type: 'text', required: true, example: 'Sample Owner' },
  { key: 'owner.phone', header: 'Owner phone', type: 'text', required: true, example: '9800000001' },
  { key: 'owner.email', header: 'Owner email', type: 'text', example: 'owner@example.com' },
  { key: 'owner.permanentAddress', header: 'Owner permanent address', type: 'text', example: 'C-12, Lajpat Nagar, New Delhi' },
  { key: '_createLogin', header: 'Create owner login', type: 'bool', example: 'no', help: 'yes = create an owner account (needs owner email)' },
  { key: '_assignedEmail', header: 'Assigned to (staff email)', type: 'text', example: '', help: 'Leave blank to assign to yourself' },
  { key: 'published', header: 'Publish on website', type: 'bool', example: 'yes' },
  { key: 'title', header: 'Title', type: 'text', example: '', help: 'Leave blank to create automatically' },
  { key: 'description', header: 'Description', type: 'text', example: '' },
  { key: 'remarks', header: 'Internal remarks', type: 'text', example: '' },
  { key: '_photos', header: 'Photo links', type: 'text', example: '', help: 'Image web links (https://...), separated by ; or new lines' },
];

const norm = (s) => String(s).trim().toLowerCase().replace(/[\s\-/]+/g, '_');

function cellText(v) {
  if (v == null) return '';
  if (v instanceof Date) return v;
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map((t) => t.text).join('');
    if (v.text != null) return String(v.text); // hyperlink
    if (v.result != null) return v.result; // formula
    return '';
  }
  return typeof v === 'string' ? v.trim() : v;
}

function parseDate(v) {
  if (v instanceof Date) return v;
  if (typeof v === 'number') return new Date(Math.round((v - 25569) * 864e5)); // Excel serial
  const m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(String(v));
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const d = new Date(Date.UTC(y, +m[2] - 1, +m[1]));
    return d.getUTCDate() === +m[1] ? d : null;
  }
  const d = new Date(v);
  return isNaN(d) ? null : d;
}

function matchEnum(v, options, key) {
  let s = norm(v);
  if (key === 'bhk') s = s.replace(/_/g, '').replace(/^(\d)$/, '$1bhk').toUpperCase().replace('BHK', 'BHK');
  if (key === 'bhk') return options.find((o) => o.toUpperCase() === s.toUpperCase()) || null;
  const aliases = { furnished: 'fully_furnished', full: 'fully_furnished', semi: 'semi_furnished', apartment: 'flat', house: 'independent_house', floor: 'builder_floor', rent: 'lease', sale: 'sell', available: 'available_immediately', immediate: 'available_immediately', available_now: 'available_immediately', self: 'owner', third: 'third_party' };
  return options.find((o) => o === s) || options.find((o) => o === aliases[s]) || null;
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  keys.slice(0, -1).forEach((k) => { o[k] = o[k] || {}; o = o[k]; });
  o[keys.at(-1)] = value;
}

// Validates one sheet row → { data, extras, errors, warnings }
export function validateRow(raw) {
  const data = {};
  const extras = {};
  const errors = [];
  const warnings = [];
  const ex = (k) => String(COLUMNS.find((c) => c.key === k).example);
  if (['unitNumber', 'society', 'owner.phone'].every((k) => String(raw[k] ?? '').trim() === ex(k))) {
    errors.push("This is the template's example row: replace it with a real property or delete it");
  }
  for (const c of COLUMNS) {
    const v = raw[c.key];
    if (v === '' || v == null) {
      if (c.required) errors.push(`${c.header} is required`);
      continue;
    }
    let out;
    switch (c.type) {
      case 'number': {
        out = Number(String(v).replace(/[,₹\s]/g, ''));
        if (isNaN(out)) { errors.push(`${c.header}: "${v}" is not a number`); continue; }
        break;
      }
      case 'bool': {
        const s = String(v).trim().toLowerCase();
        if (YES.includes(s)) out = true; else if (NO.includes(s)) out = false; else { errors.push(`${c.header}: use yes or no`); continue; }
        break;
      }
      case 'date': {
        out = parseDate(v);
        if (!out) { errors.push(`${c.header}: "${v}" is not a valid date (use DD/MM/YYYY)`); continue; }
        break;
      }
      case 'enum': {
        out = matchEnum(v, c.options, c.key);
        if (!out) { errors.push(`${c.header}: "${v}" is not one of ${c.options.map(label).join(', ')}`); continue; }
        break;
      }
      case 'accessories': {
        out = String(v).split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
          const [name, qty, ...rest] = x.split(':').map((y) => y.trim());
          return { name, quantity: Number(qty) || 1, remarks: rest.join(':') || undefined };
        });
        break;
      }
      default:
        out = String(v instanceof Date ? v.toISOString().slice(0, 10) : v).trim();
    }
    if (c.key.startsWith('_')) extras[c.key.slice(1)] = out;
    else setPath(data, c.key, out);
  }
  if (data.owner?.phone && !/^\+?\d[\d\s-]{8,}$/.test(data.owner.phone)) errors.push('Owner phone does not look like a phone number');
  if (data.owner?.email && !/^\S+@\S+\.\S+$/.test(data.owner.email)) errors.push('Owner email is not valid');
  if (extras.createLogin && !data.owner?.email) errors.push('Create owner login needs an owner email');
  if (data.status === 'available_from' && !data.availableFrom) errors.push('Available from date is required when status is "available from"');
  if (data.propertyType === 'plot') data.bhk = 'NA';
  if (data.purpose !== 'sell' && !data.expectedRent) warnings.push('No expected rent');
  if (['sell', 'both'].includes(data.purpose) && !data.expectedSaleRate) warnings.push('No expected sale rate');
  if (extras.photos) {
    const links = String(extras.photos).split(/[;\n,\s]+/).filter(Boolean);
    const bad = links.filter((l) => !/^https:\/\/\S+$/i.test(l));
    if (bad.length) warnings.push(`${bad.length} photo link(s) ignored (must start with https://)`);
    data.media = links.filter((l) => /^https:\/\/\S+$/i.test(l)).slice(0, 20).map((url) => ({ url, kind: 'image' }));
  }
  return { data, extras, errors, warnings };
}

// Reads .xlsx or .csv into an array of { rowNumber, raw } keyed by column key (matched by header text)
export async function readSheet(buffer, filename) {
  const wb = new ExcelJS.Workbook();
  if (/\.csv$/i.test(filename)) {
    const { Readable } = await import('stream');
    await wb.csv.read(Readable.from(buffer.toString('utf8').replace(/^\uFEFF/, '')));
  } else {
    await wb.xlsx.load(buffer);
  }
  const ws = wb.worksheets.find((w) => w.name.toLowerCase() === 'properties') || wb.worksheets[0];
  if (!ws) throw Object.assign(new Error('The file has no sheets'), { status: 400 });
  const byHeader = Object.fromEntries(COLUMNS.map((c) => [norm(c.header.replace(/\(.*?\)/g, '')), c.key]));
  const headerRow = ws.getRow(1);
  const map = {};
  const unknown = [];
  headerRow.eachCell((cell, col) => {
    const h = String(cellText(cell.value) || '').replace(/\s*\*$/, '');
    const key = byHeader[norm(h.replace(/\(.*?\)/g, ''))];
    if (key) map[col] = key; else if (h) unknown.push(h);
  });
  if (!Object.keys(map).length) throw Object.assign(new Error('Could not find the column headings. Please use the template.'), { status: 400 });
  const rows = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const raw = {};
    let any = false;
    Object.entries(map).forEach(([col, key]) => {
      const v = cellText(row.getCell(+col).value);
      if (v !== '' && v != null) any = true;
      raw[key] = v;
    });
    if (any) rows.push({ rowNumber: n, raw });
  });
  return { rows, unknownColumns: unknown };
}

export async function buildTemplate() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Properties', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = COLUMNS.map((c) => ({ header: c.header + (c.required ? ' *' : ''), key: c.key, width: Math.max(14, c.header.length + 4) }));
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  ws.getRow(1).height = 30;
  ws.getRow(1).alignment = { vertical: 'middle', wrapText: true };
  ws.addRow(Object.fromEntries(COLUMNS.map((c) => [c.key, c.example])));
  ws.getRow(2).font = { italic: true, color: { argb: 'FF6B7280' } };
  // Dropdowns for enum and yes/no columns (rows 2..1001)
  COLUMNS.forEach((c, i) => {
    const list = c.type === 'enum' ? c.options.map(label) : c.type === 'bool' ? ['yes', 'no'] : null;
    if (!list) return;
    const col = ws.getColumn(i + 1).letter;
    for (let r = 2; r <= 1001; r++) ws.getCell(`${col}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${list.join(',')}"`] };
  });
  const help = wb.addWorksheet('Help');
  help.columns = [{ header: 'Column', width: 30 }, { header: 'Required', width: 10 }, { header: 'Allowed values / format', width: 70 }];
  help.getRow(1).font = { bold: true };
  COLUMNS.forEach((c) => help.addRow([c.header, c.required ? 'Yes' : '', c.type === 'enum' ? c.options.map(label).join(', ') : c.type === 'bool' ? 'yes / no' : c.help || (c.type === 'number' ? 'Number' : 'Text')]));
  help.addRow([]);
  help.addRow(['Notes', '', 'Row 2 is an example: replace or delete it. Up to 1000 rows per file. Same society + tower + unit + city as an existing property is skipped as a duplicate.']);
  return wb.xlsx.writeBuffer();
}
