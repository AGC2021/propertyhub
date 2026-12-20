// End-to-end API smoke test. Runs the main business flow in order against a running server.
// Needs: server running (npm run dev:server) on a SEEDED, NON-PRODUCTION database (npm run seed).
// Run:   npm run smoke            (from the repo root)
//        API_URL=http://localhost:5000 node scripts/smoke.mjs   (from server/)
// Creates test records tagged "Smoke <run id>". Exit code 1 if any check fails.
// WARN lines are known issues listed in CLAUDE.md; they do not fail the run.

const BASE = (process.env.API_URL || 'http://localhost:5000') + '/api';
const RUN = Date.now().toString(36).toUpperCase();
const rnd8 = () => String(Math.floor(1e7 + Math.random() * 9e7));
let pass = 0, fail = 0, warn = 0, section = '';

const ok = (cond, msg, extra) => {
  if (cond) { pass++; console.log(`  PASS  ${msg}`); }
  else { fail++; console.log(`  FAIL  ${msg}${extra !== undefined ? '  -> ' + JSON.stringify(extra).slice(0, 300) : ''}`); }
  return cond;
};
const known = (cond, msg) => { if (cond) { warn++; console.log(`  WARN  ${msg}`); } else { pass++; console.log(`  PASS  fixed: ${msg}`); } };
const step = (name) => { section = name; console.log(`\n[${name}]`); };

async function call(path, { method = 'GET', token, body, form, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const type = res.headers.get('content-type') || '';
  const data = raw ? Buffer.from(await res.arrayBuffer()) : type.includes('json') ? await res.json() : await res.text();
  return { status: res.status, type, data, headers: res.headers };
}

// 1x1 PNG and a minimal PDF for upload tests
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
function fileForm(fields, buf, name, mime, fieldName = 'file') {
  const f = new FormData();
  Object.entries(fields).forEach(([k, v]) => f.append(k, v));
  f.append(fieldName, new Blob([buf], { type: mime }), name);
  return f;
}

async function main() {
  step('1. Server health');
  const h = await call('/health').catch((e) => ({ status: 0, data: e.message }));
  if (!ok(h.status === 200 && h.data.ok, 'GET /api/health', h.data)) {
    console.log('\nServer is not reachable at ' + BASE + '. Start it with npm run dev:server and seed with npm run seed.');
    process.exit(1);
  }

  step('2. Auth and roles');
  const T = {}, ME = {};
  for (const who of ['admin', 'manager', 'telecaller', 'field', 'partner', 'owner']) {
    const r = await call('/auth/login', { method: 'POST', body: { email: `${who}@demo.in`, password: 'Demo@123' } });
    ok(r.status === 200 && r.data.token, `login ${who}@demo.in`, r.data);
    T[who] = r.data.token; ME[who] = r.data.user;
  }
  if (Object.values(T).some((t) => !t)) { console.log('\nDemo users missing. Run npm run seed first.'); process.exit(1); }
  ok((await call('/auth/login', { method: 'POST', body: { email: 'admin@demo.in', password: 'wrong' } })).status === 401, 'wrong password is refused (401)');
  const reg = await call('/auth/register', { method: 'POST', body: { name: `Smoke Renter ${RUN}`, email: `renter-${RUN}@smoke.test`, password: 'Smoke@123', role: 'superadmin' } });
  ok(reg.status === 201 && reg.data.user.role === 'renter', 'self sign-up asking for superadmin becomes renter', reg.data);
  T.renter = reg.data.token;
  ok((await call('/leads', { token: T.renter })).status === 403, 'renter cannot list leads (403)');
  ok((await call('/properties', { token: T.renter })).status === 403, 'renter cannot list internal properties (403)');
  ok((await call('/leads')).status === 401, 'anonymous cannot list leads (401)');

  step('3. Users and hierarchy');
  const badRole = await call('/users', { method: 'POST', token: T.manager, body: { name: 'x', email: `x-${RUN}@smoke.test`, password: 'Smoke@123', role: 'superadmin' } });
  ok(badRole.status === 403, 'manager cannot create a superadmin (403)');
  const emp = await call('/users', { method: 'POST', token: T.manager, body: { name: `Smoke Exec ${RUN}`, email: `exec-${RUN}@smoke.test`, password: 'Smoke@123', role: 'employee', designation: 'Field Executive' } });
  ok(emp.status === 201 && String(emp.data.reportsTo) === String(ME.manager.id), 'manager creates employee reporting to them', emp.data);
  ok((await call('/users', { token: T.telecaller })).status === 403, 'employee cannot list users (403)');
  const tree = await call('/users/tree', { token: T.admin });
  ok(tree.status === 200 && Array.isArray(tree.data) && tree.data.length > 0, 'admin sees the org tree');

  step('4. Properties');
  const ownerPhone = '98' + rnd8();
  const propBody = {
    city: 'Noida', state: 'Uttar Pradesh', pincode: '201309', sector: 'Sector 62', society: `Smoke Society ${RUN}`,
    bhk: '2BHK', furnishing: 'semi_furnished', bathrooms: 2, purpose: 'lease', expectedRent: 25000, securityDeposit: 50000, leasePeriodMonths: 11,
    owner: { name: `Smoke Owner ${RUN}`, phone: ownerPhone, email: `owner-${RUN}@smoke.test`, permanentAddress: 'Delhi' },
    keys: { holder: 'company', advanceNoticeHours: 24 }, accessories: [{ name: 'AC', quantity: 2 }],
    published: true, assignedTo: ME.field.id,
  };
  const pc = await call('/properties', { method: 'POST', token: T.admin, body: propBody });
  ok(pc.status === 201 && pc.data.code?.startsWith('PH-'), 'admin creates a property with a PH- code', pc.data);
  const prop = pc.data;
  ok(prop.infoStatus === 'pending' && prop.missingFields?.includes('Photos'), 'no photo -> info pending, "Photos" missing', prop.missingFields);
  ok(prop.approved === true, 'admin listing is approved by default');
  const media = await call(`/properties/${prop._id}/media`, { method: 'POST', token: T.admin, form: fileForm({}, PNG, 'photo.png', 'image/png', 'files') });
  ok(media.status === 200 && media.data.infoStatus === 'complete', 'photo upload -> info complete', media.data.missingFields);

  const op = await call('/properties', { method: 'POST', token: T.owner, body: { ...propBody, society: `Smoke Owner Listing ${RUN}`, approved: true, verified: true, published: true, status: 'occupied' } });
  ok(op.status === 201 && op.data.approved === false && op.data.verified === false, 'owner listing stays unapproved and unverified', op.data);
  ok(op.data.published === false && op.data.status === 'available_immediately', 'owner cannot publish or set status');
  ok(op.data.source === 'owner' && String(op.data.owner?.user) === String(ME.owner.id), 'owner listing is linked to the owner user');

  ok((await call(`/properties/${prop._id}`, { token: T.telecaller })).status === 404, 'telecaller cannot open a property assigned to the field exec (scope)');
  ok((await call(`/properties/${prop._id}`, { token: T.manager })).status === 200, 'manager can open it (their team)');
  ok((await call(`/properties/${prop._id}`, { token: T.owner })).status === 404, 'owner cannot open someone else\'s property');

  const st = await call(`/properties/${prop._id}/status`, { method: 'PATCH', token: T.field, body: { status: 'nonsense' } });
  ok(st.status === 400, 'invalid status is refused (400)');
  const st2 = await call(`/properties/${prop._id}/status`, { method: 'PATCH', token: T.field, body: { status: 'available_immediately', note: 'smoke' } });
  ok(st2.status === 200 && st2.data.statusHistory.length >= 2, 'status change is recorded in history');

  step('5. Public website and feeds');
  const pub = await call(`/properties/public?society=${encodeURIComponent(propBody.society)}`);
  ok(pub.status === 200 && pub.data.items.some((x) => x.code === prop.code), 'property appears in public search');
  const pubOne = await call(`/properties/public/${prop.code}`);
  ok(pubOne.status === 200 && !pubOne.data.owner && !pubOne.data.keys?.contactPhone && !pubOne.data.statusHistory, 'public property page hides owner, key contact and history', Object.keys(pubOne.data || {}));
  const feed = await call('/properties/feed.csv');
  ok(feed.status === 200 && feed.type.includes('text/csv') && feed.data.includes(prop.code) && feed.data.includes('?src=portal'), 'CSV feed lists the property with a tracked link');
  const sp = await call('/settings/public');
  ok(sp.status === 200 && 'companyName' in sp.data, 'public settings load');

  step('6. Leads: website, visit request, log visit, stages');
  ok((await call('/leads/enquiry', { method: 'POST', body: { name: 'x', phone: '123' } })).status === 400, 'enquiry with a bad phone is refused (400)');
  const enq = await call('/leads/enquiry', { method: 'POST', body: { name: `Smoke Enquiry ${RUN}`, phone: '97' + rnd8(), propertyCode: prop.code, src: 'facebook' } });
  ok(enq.status === 201, 'website enquiry creates a lead');
  const soon = await call('/leads/visit-request', { method: 'POST', body: { name: 'Smoke', phone: '96' + rnd8(), propertyCode: prop.code, preferredAt: new Date(Date.now() + 3600e3).toISOString() } });
  ok(soon.status === 400, 'visit sooner than the key holder\'s 24h notice is refused (400)', soon.data);
  const later = await call('/leads/visit-request', { method: 'POST', body: { name: `Smoke Visit ${RUN}`, phone: '96' + rnd8(), propertyCode: prop.code, preferredAt: new Date(Date.now() + 48 * 3600e3).toISOString(), src: 'whatsapp' } });
  ok(later.status === 201, 'visit after the notice period is accepted');

  const renterPhone = '95' + rnd8();
  const lv = await call('/leads/visit', { method: 'POST', token: T.field, body: { name: `Smoke Tenant ${RUN}`, phone: renterPhone, email: `tenant-${RUN}@smoke.test`, propertyId: prop._id, interested: true } });
  ok(lv.status === 201 && lv.data.lead.stage === 'proposal_sent', 'field exec logs a visit -> proposal sent', lv.data.lead?.stage);
  ok(lv.data.whatsapp?.startsWith('https://wa.me/91'), 'proposal WhatsApp link uses +91');
  const lead = lv.data.lead;
  ok((await call(`/leads/${lead._id}`, { token: T.telecaller })).status === 404, 'telecaller cannot open the field exec\'s lead (scope)');
  ok((await call(`/leads/${lead._id}`, { token: T.manager })).status === 200, 'manager can open it');
  const pdf = await call(`/leads/${lead._id}/proposal.pdf`, { token: T.field, raw: true });
  ok(pdf.status === 200 && pdf.data.subarray(0, 4).toString() === '%PDF', 'renter proposal PDF generates');
  ok((await call(`/leads/${lead._id}`, { method: 'PUT', token: T.field, body: { stage: 'closed' } })).status === 400, 'stage cannot be set to closed by edit (400)');
  ok((await call(`/leads/${lead._id}/close`, { method: 'POST', token: T.field, body: { agreementSigned: true } })).status === 400, 'close without deposit paid is refused (400)');
  const act = await call(`/leads/${lead._id}/activity`, { method: 'POST', token: T.field, body: { type: 'call', text: 'Smoke call' } });
  ok(act.status === 200 && act.data.activity.some((a) => a.text === 'Smoke call'), 'call note added to timeline');

  step('7. Renter KYC (private upload link)');
  const rl = await call('/documents/link', { method: 'POST', token: T.field, body: { lead: lead._id } });
  ok(rl.status === 200 && rl.data.link?.includes('/documents/'), 'renter upload link created', rl.data);
  const rtoken = rl.data.link.split('/').pop();
  ok((await call('/documents/upload/short')).status === 404, 'invalid upload token is refused');
  const up0 = await call(`/documents/upload/${rtoken}`);
  ok(up0.status === 200 && up0.data.party === 'renter' && up0.data.summary.status === 'not_started', 'upload page loads, KYC not started');
  ok(!('sale_deed' in (up0.data.types || {})), 'renter is not offered owner document types');
  const bad = await call(`/documents/upload/${rtoken}`, { method: 'POST', form: fileForm({ docType: 'aadhaar' }, Buffer.from('hi'), 'a.txt', 'text/plain') });
  ok(bad.status === 400, 'non-image/PDF upload is refused (400)');
  for (const [docType, buf, name, mime] of [['aadhaar', PNG, 'id.png', 'image/png'], ['address_proof', PDF, 'addr.pdf', 'application/pdf'], ['photo', PNG, 'me.png', 'image/png'], ['salary_slip', PDF, 'slip.pdf', 'application/pdf']]) {
    const u = await call(`/documents/upload/${rtoken}`, { method: 'POST', form: fileForm({ docType, docNumber: '1234 5678 9012' }, buf, name, mime) });
    ok(u.status === 201, `renter uploads ${docType}`, u.data);
  }
  let rdocs = await call(`/documents?lead=${lead._id}`, { token: T.admin });
  ok(rdocs.data.summary?.status === 'submitted', 'KYC is "submitted" after all groups uploaded', rdocs.data.summary);
  ok(rdocs.data.documents.every((d) => !d.docNumberLast4 || d.docNumberLast4 === '9012'), 'only the last 4 digits of ID numbers are stored');
  const d0 = rdocs.data.documents[0];
  ok((await call(`/documents/${d0._id}/file`)).status === 401, 'KYC file needs login (401)');
  ok((await call(`/documents/${d0._id}/file`, { token: T.telecaller })).status === 404, 'KYC file hidden from staff outside scope');
  ok((await call(`/documents/${d0._id}/file`, { token: T.admin, raw: true })).status === 200, 'admin can open the KYC file');
  const leaked = await fetch(BASE.replace(/\/api$/, '') + '/uploads/' + d0.file.storedAs);
  ok(leaked.status === 404, 'KYC file is NOT reachable under public /uploads');
  ok((await call(`/documents/${d0._id}`, { method: 'PATCH', token: T.admin, body: { status: 'rejected' } })).status === 400, 'reject without a reason is refused (400)');
  for (const d of rdocs.data.documents) await call(`/documents/${d._id}`, { method: 'PATCH', token: T.admin, body: { status: 'verified' } });
  rdocs = await call(`/documents?lead=${lead._id}`, { token: T.admin });
  ok(rdocs.data.summary?.status === 'verified', 'all verified -> renter KYC verified');

  step('8. Owner documents');
  const ol = await call('/documents/link', { method: 'POST', token: T.admin, body: { property: prop._id } });
  const otoken = ol.data.link?.split('/').pop();
  ok(ol.status === 200 && otoken, 'owner upload link created');
  for (const [docType, buf, name, mime] of [['pan', PNG, 'pan.png', 'image/png'], ['sale_deed', PDF, 'deed.pdf', 'application/pdf'], ['electricity_bill', PDF, 'bill.pdf', 'application/pdf']]) {
    const u = await call(`/documents/upload/${otoken}`, { method: 'POST', form: fileForm({ docType }, buf, name, mime) });
    ok(u.status === 201, `owner uploads ${docType}`, u.data);
  }
  const odocs = await call(`/documents?property=${prop._id}`, { token: T.admin });
  for (const d of odocs.data.documents) await call(`/documents/${d._id}`, { method: 'PATCH', token: T.admin, body: { status: 'verified' } });
  const odocs2 = await call(`/documents?property=${prop._id}`, { token: T.admin });
  ok(odocs2.data.summary?.status === 'verified', 'owner documents verified');
  const queue = await call('/documents/queue', { token: T.manager });
  ok(queue.status === 200 && Array.isArray(queue.data), 'manager sees the document check queue');

  step('9. Rent agreement: draft, review, conditions, versions, sign');
  const ac = await call('/agreements', { method: 'POST', token: T.admin, body: { leadId: lead._id } });
  ok(ac.status === 201 && ac.data.number?.startsWith('RA-'), 'agreement drafted from the lead', ac.data);
  const ag = ac.data;
  ok(ag.monthlyRent === 25000 && ag.landlord?.name === propBody.owner.name && ag.inventory?.[0]?.item === 'AC', 'rent, landlord and inventory prefilled from the property');
  const again = await call('/agreements', { method: 'POST', token: T.admin, body: { leadId: lead._id } });
  ok(again.status === 200 && again.data._id === ag._id, 'second create returns the same open agreement');
  ok((await call(`/agreements/${ag._id}`, { method: 'PUT', token: T.admin, body: { noticeDays: 30, policeStation: 'Sector 58' } })).status === 200, 'staff edits details');
  const sr = await call(`/agreements/${ag._id}/send-review`, { method: 'POST', token: T.admin });
  ok(sr.status === 200 && sr.data.tenant?.link && sr.data.landlord?.link, 'review links created for both sides');
  const tt = sr.data.tenant.link.split('/').pop(), lt = sr.data.landlord.link.split('/').pop();
  const rv = await call(`/agreements/review/${tt}`);
  ok(rv.status === 200 && rv.data.side === 'tenant' && rv.data.html?.length > 1000, 'tenant review page shows the agreement');
  ok((await call(`/agreements/review/${tt}/conditions`, { method: 'POST', body: { text: 'Landlord to repaint before move-in' } })).status === 200, 'tenant proposes a special condition');
  ok((await call(`/agreements/review/${lt}/agree`, { method: 'POST' })).status === 400, 'landlord cannot agree while a condition is pending (400)');
  const lv2 = await call(`/agreements/review/${lt}`);
  const cid = lv2.data.conditions.find((c) => c.status === 'proposed')?._id;
  ok((await call(`/agreements/review/${lt}/conditions/${cid}`, { method: 'POST', body: { decision: 'accept' } })).status === 200, 'landlord accepts the condition');
  await call(`/agreements/review/${tt}/agree`, { method: 'POST' });
  const la = await call(`/agreements/review/${lt}/agree`, { method: 'POST' });
  ok(la.status === 200 && la.data.status === 'agreed', 'both agree -> agreement is final ("agreed")', la.data);
  const v1 = (await call(`/agreements/${ag._id}`, { token: T.admin })).data.version;
  await call(`/agreements/${ag._id}`, { method: 'PUT', token: T.admin, body: { rentDueDay: 5 } });
  const reopened = (await call(`/agreements/${ag._id}`, { token: T.admin })).data;
  ok(reopened.version === v1 + 1 && reopened.status === 'in_review' && !reopened.tenantAgreedAt, 'edit after agreeing bumps the version and asks both to agree again');
  ok((await call(`/agreements/${ag._id}/signed`, { method: 'POST', token: T.admin })).status === 400, 'cannot mark signed before both agree again (400)');
  await call(`/agreements/review/${tt}/agree`, { method: 'POST' });
  await call(`/agreements/review/${lt}/agree`, { method: 'POST' });
  const docx = await call(`/agreements/${ag._id}/agreement.docx`, { token: T.admin, raw: true });
  ok(docx.status === 200 && docx.data.subarray(0, 2).toString() === 'PK' && !/DRAFT/.test(docx.headers.get('content-disposition') || ''), 'final Word agreement downloads without DRAFT');
  const police = await call(`/agreements/${ag._id}/police-letter.docx`, { token: T.admin, raw: true });
  ok(police.status === 200 && police.data.subarray(0, 2).toString() === 'PK', 'police verification letter downloads');
  const signed = await call(`/agreements/${ag._id}/signed`, { method: 'POST', token: T.admin });
  ok(signed.status === 200 && signed.data.status === 'signed', 'marked signed (KYC and owner docs verified, no override needed)', signed.data);
  ok((await call(`/agreements/${ag._id}`, { method: 'PUT', token: T.admin, body: { noticeDays: 60 } })).status === 400, 'signed agreement cannot be edited (400)');

  step('10. Closure and dashboard');
  const before = (await call('/dashboard', { token: T.admin })).data.totals?.closures || 0;
  const cl = await call(`/leads/${lead._id}/close`, { method: 'POST', token: T.field, body: { agreementSigned: true, depositPaid: true, depositAmount: 50000, dealValue: 25000, companyRevenue: 12500 } });
  ok(cl.status === 200 && cl.data.stage === 'closed' && cl.data.closedByType === 'employee' && String(cl.data.closedBy) === String(ME.field.id), 'lead closes and is credited to the field exec', cl.data);
  const pAfter = await call(`/properties/${prop._id}`, { token: T.admin });
  ok(pAfter.data.status === 'occupied', 'property becomes occupied');
  const dash = await call('/dashboard', { token: T.admin });
  ok(dash.status === 200 && dash.data.totals.closures === before + 1, 'dashboard counts the new closure');
  ok((await call('/dashboard', { token: T.owner })).status === 403, 'owner cannot see the company dashboard (403)');

  step('11. Owner proposal and settings');
  const opdf = await call('/proposals/owner.pdf?sample=1', { token: T.admin, raw: true });
  ok(opdf.status === 200 && opdf.data.subarray(0, 4).toString() === '%PDF', 'owner proposal PDF generates');
  const ops = await call('/proposals/owner', { method: 'POST', token: T.telecaller, body: { ownerName: 'Smoke Prospect', phone: '94' + rnd8(), society: 'Green Heights', city: 'Noida' } });
  ok(ops.status === 200 && ops.data.whatsapp?.startsWith('https://wa.me/'), 'owner proposal prepared for a new prospect');
  ok((await call('/settings', { method: 'PUT', token: T.manager, body: { companyName: 'x' } })).status === 403, 'manager cannot change settings (403)');
  const tpl = await call('/settings/agreement-template', { token: T.manager });
  ok(tpl.status === 200 && tpl.data.template?.sections?.length > 0, 'agreement template loads');

  step('11b. Bulk property import (Excel / CSV)');
  const tplx = await call('/properties/import-template.xlsx', { token: T.manager, raw: true });
  ok(tplx.status === 200 && tplx.data.subarray(0, 2).toString() === 'PK', 'manager downloads the import template');
  ok((await call('/properties/import-template.xlsx', { token: T.owner })).status === 403, 'owner cannot use bulk import (403)');
  const csvRow = (unit, phone) => ['flat', '2BHK', 'Uttar Pradesh', 'Noida', `Smoke Import ${RUN}`, unit, 'lease', 21000, `Smoke Import Owner ${RUN}`, phone].join(',');
  const csv = ['Property type,BHK,State,City,Society,Flat / unit no.,Purpose,Expected rent,Owner name,Owner phone',
    csvRow('A-101', '91' + rnd8()), csvRow('A-101', '91' + rnd8()), csvRow('A-102', '123')].join('\n');
  const csvForm = () => fileForm({}, Buffer.from(csv), 'smoke.csv', 'text/csv');
  const dry = await call('/properties/import?dryRun=1', { method: 'POST', token: T.manager, form: csvForm() });
  ok(dry.status === 200 && dry.data.summary?.total === 3 && dry.data.summary.valid === 1, 'dry run: 1 ready, duplicate unit and bad phone flagged', dry.data.summary);
  const imp = await call('/properties/import', { method: 'POST', token: T.manager, form: csvForm() });
  ok(imp.status === 201 && imp.data.summary?.created === 1 && imp.data.created[0]?.code?.startsWith('PH-'), 'import creates only the valid row', imp.data.summary);
  const imp2 = await call('/properties/import?dryRun=1', { method: 'POST', token: T.manager, form: csvForm() });
  ok(imp2.data.summary?.valid === 0, 're-uploading the same sheet finds the unit already listed');
  const pimp = await call('/properties/import', { method: 'POST', token: T.partner, form: fileForm({}, Buffer.from(csv.split('\n')[0] + '\n' + csvRow('P-1', '92' + rnd8())), 'p.csv', 'text/csv') });
  const pprop = pimp.data.created?.[0] && (await call(`/properties/${pimp.data.created[0]._id}`, { token: T.admin })).data;
  ok(pprop && pprop.approved === false && pprop.published === false && pprop.source === 'partner', 'partner import waits for approval and is not published', pprop);

  step('12. Known issues (see CLAUDE.md; WARN = still present)');
  const ma = await call('/leads', { method: 'POST', token: T.telecaller, body: { name: `Smoke MA ${RUN}`, phone: '93' + rnd8(), companyRevenue: 999999, agreementSigned: true, depositPaid: true } });
  known(ma.data?.companyRevenue === 999999 || ma.data?.agreementSigned === true, 'K1 POST /api/leads accepts closing fields (companyRevenue, agreementSigned, depositPaid) from the body');
  const un = await call('/properties', { method: 'POST', token: T.admin, body: { ...propBody, society: `Smoke Unapproved ${RUN}`, approved: false, published: true } });
  known((await call(`/properties/public/${un.data.code}`)).status === 200, 'K2 GET /api/properties/public/:code shows published but UNAPPROVED properties');
  const hijack = await call('/leads/visit', { method: 'POST', token: T.telecaller, body: { name: 'Other', phone: renterPhone, propertyId: prop._id } });
  known(hijack.status === 201 && hijack.data.lead?._id === lead._id, 'K3 POST /api/leads/visit matches an existing lead by phone outside the user\'s scope');
}

main()
  .catch((e) => { fail++; console.log(`\n  FAIL  crashed in "${section}": ${e.stack || e}`); })
  .finally(() => {
    console.log(`\n${pass} passed, ${fail} failed, ${warn} known issues (run ${RUN})`);
    process.exit(fail ? 1 : 0);
  });
