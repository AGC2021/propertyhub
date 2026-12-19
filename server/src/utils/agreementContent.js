// Builds the agreement as a list of neutral blocks, rendered to DOCX (final) or HTML (review page).
import { DEFAULT_AGREEMENT } from './agreementTemplate.js';

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function two(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
function three(n) { return (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : ''); }
// Indian numbering: crore, lakh, thousand
export function inWords(num) {
  let n = Math.round(Number(num) || 0);
  if (!n) return 'Rupees Zero';
  const parts = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(inWords(crore).replace('Rupees ', '') + ' Crore');
  if (lakh) parts.push(two(lakh) + ' Lakh');
  if (thousand) parts.push(two(thousand) + ' Thousand');
  if (n) parts.push(three(n));
  return 'Rupees ' + parts.join(' ');
}

const BLANK = '__________';
const rs = (n) => (n || n === 0 ? '₹' + Number(n).toLocaleString('en-IN') : '₹' + BLANK);
const d = (x) => (x ? new Date(x).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '____/____/20____');
const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const label = (s) => (s ? String(s).replace(/_/g, ' ') : '');
const v = (x) => (x === undefined || x === null || x === '' ? BLANK : String(x));
const TYPE_LABEL = { flat: 'Flat / Apartment', villa: 'Villa', plot: 'Plot', independent_house: 'Independent House', builder_floor: 'Builder Floor' };

export function agreementVars(a, p, settings) {
  const maint = { landlord: 'the Landlord', tenant: 'the Tenant', shared: `the Landlord and the Tenant as follows: ${a.maintenanceShareText || BLANK}` };
  return {
    companyName: settings.companyName,
    propertyTypeLabel: TYPE_LABEL[p.propertyType] || 'Residential premises',
    startDate: d(a.startDate),
    endDate: d(a.endDate),
    termMonths: v(a.termMonths),
    possessionDate: d(a.possessionDate || a.startDate),
    monthlyRent: rs(a.monthlyRent),
    monthlyRentWords: a.monthlyRent ? inWords(a.monthlyRent) : 'Rupees ' + BLANK,
    rentDueDayOrdinal: ordinal(a.rentDueDay || 5),
    paymentModes: (a.paymentModes || []).join(' / ') || BLANK,
    proRataBasis: a.proRataBasis,
    rentRevisionText: a.escalationPercent ? `During the fixed term, rent shall increase by ${a.escalationPercent}% from ${a.escalationFrom || BLANK}.` : 'During the fixed term, rent shall remain unchanged.',
    securityDeposit: rs(a.securityDeposit),
    securityDepositWords: a.securityDeposit ? inWords(a.securityDeposit) : 'Rupees ' + BLANK,
    depositMode: a.depositMode || BLANK,
    depositDate: d(a.depositDate),
    depositRefundDays: v(a.depositRefundDays),
    utilityReconcileDays: v(a.utilityReconcileDays),
    lockInText: a.lockInMonths
      ? `The agreed lock-in period is ${a.lockInMonths} months from the commencement date. If either party ends the tenancy during the lock-in, ${a.lockInExitTerms || BLANK}, to the extent legally enforceable.`
      : 'There is no lock-in period.',
    noticeDays: v(a.noticeDays),
    cureDays: v(a.cureDays),
    maintenanceText: maint[a.maintenancePaidBy] || BLANK,
    maintenanceAmountText: p.maintenance ? ` (currently about ${rs(p.maintenance)} per month)` : '',
    oneTimeChargesPaidBy: a.oneTimeChargesPaidBy || BLANK,
    minorRepairLimit: rs(a.minorRepairLimit),
    furnishingLabel: label(p.furnishing) || 'unfurnished',
    pets: a.pets || BLANK,
    smoking: a.smoking || BLANK,
    accessFrom: a.accessFrom || BLANK,
    accessTo: a.accessTo || BLANK,
    policeStationText: a.policeStation ? ` (${a.policeStation})` : '',
    landlordContact: [a.landlord?.mobile, a.landlord?.email].filter(Boolean).join(', ') || BLANK,
    tenantContact: [a.tenant?.mobile, a.tenant?.email].filter(Boolean).join(', ') || BLANK,
    state: p.state || 'the State where the Premises are situated',
    stampDuty: rs(a.stampDuty),
    stampDutyPaidBy: a.stampDutyPaidBy,
    registrationFee: rs(a.registrationFee),
    registrationFeePaidBy: a.registrationFeePaidBy,
    otherCost: rs(a.otherCost),
    otherCostPaidBy: a.otherCostPaidBy,
  };
}

const fill = (t, vars) => String(t || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? BLANK);

function partyText(role, x) {
  return `${role}: ${x?.title || 'Mr./Ms.'} ${v(x?.name)}, ${x?.relation ? x.relation : 'son/daughter/spouse of ' + BLANK}, aged ${v(x?.age)} years, PAN ${x?.pan || '(optional) ' + BLANK}, mobile ${v(x?.mobile)}, email ${v(x?.email)}, permanent address ${v(x?.permanentAddress)}${x?.currentAddress ? ', current address ' + x.currentAddress : ''}.`;
}

const STATE_CHECKS = {
  delhi: ['Delhi (NCT)', 'Confirm current Delhi stamp duty / e-stamp process and registration fee with the Delhi Revenue / Registration Department. Check whether the Delhi Rent Control Act, 1958 applies to the premises. Confirm the current tenant verification process with the jurisdictional Delhi Police station or official portal.'],
  up: ['Uttar Pradesh – Noida / Greater Noida / Ghaziabad', 'Check the Uttar Pradesh Regulation of Urban Premises Tenancy Act, 2021 and its applicability to the premises. Where applicable, comply with the prescribed tenancy agreement, Rent Authority intimation, time limits, forms and deposit / notice provisions. Verify current UP stamp duty and registration charges with the Sub-Registrar. Confirm local police tenant verification.'],
  haryana: ['Haryana – Gurugram / Faridabad / Manesar', 'Check Haryana rent-control law and applicable notifications for the premises. Confirm stamp duty and registration fee with the Haryana Revenue / Registration Department. Confirm tenant verification and society / RWA requirements with the jurisdictional police station or official portal.'],
};
function stateKey(state = '', city = '') {
  const s = (state + ' ' + city).toLowerCase();
  if (s.includes('delhi')) return ['delhi'];
  if (s.includes('uttar') || /noida|ghaziabad/.test(s)) return ['up'];
  if (s.includes('haryana') || /gurugram|gurgaon|faridabad|manesar/.test(s)) return ['haryana'];
  return ['delhi', 'up', 'haryana'];
}

export function buildAgreementBlocks({ agreement: a, property: p, settings, draft = true }) {
  const tpl = settings.agreementTemplate?.sections?.length ? settings.agreementTemplate : DEFAULT_AGREEMENT;
  const vars = agreementVars(a, p, settings);
  const B = [];
  const addr = [p.unitNumber && `House/Flat No. ${p.unitNumber}`, p.floor && `Floor ${p.floor}`, p.towerBlock && `Tower/Block ${p.towerBlock}`, p.society, p.sector, p.city, a.district && `District ${a.district}`, p.state, p.pincode && `PIN ${p.pincode}`].filter(Boolean).join(', ');

  if (draft) B.push({ type: 'note', text: `DRAFT for review (version ${a.version}). Not valid until executed on stamp paper and signed by both parties.` });
  B.push({ type: 'title', text: fill(tpl.title || DEFAULT_AGREEMENT.title, vars) });
  B.push({ type: 'subtitle', text: fill(tpl.subtitle || DEFAULT_AGREEMENT.subtitle, vars) + `   ·   Agreement No. ${a.number}` });

  // 1. Parties
  B.push({ type: 'heading', text: '1. Date, place and parties' });
  B.push({ type: 'para', text: `This Agreement is made at ${v(a.place || p.city)} on ${d(a.executionDate)}.` });
  B.push({ type: 'para', text: partyText('LANDLORD / OWNER (First Party)', a.landlord) + ' The Landlord states that they are the owner or duly authorised person entitled to let the Premises.' });
  (a.coLandlords || []).forEach((c, i) => B.push({ type: 'para', text: partyText(`CO-LANDLORD ${i + 1}`, c) }));
  B.push({ type: 'para', text: partyText('TENANT (Second Party)', a.tenant) });
  (a.coTenants || []).forEach((c, i) => B.push({ type: 'para', text: partyText(`CO-TENANT ${i + 1}`, c) }));
  if (a.coTenants?.length) B.push({ type: 'para', text: `Each co-tenant’s liability for rent and obligations shall be ${a.coTenantLiability}.` });

  // 2. Property
  B.push({ type: 'heading', text: '2. Property and permitted occupants' });
  B.push({ type: 'para', text: 'The Landlord lets to the Tenant the residential premises described below (the “Premises”):' });
  B.push({
    type: 'table',
    rows: [
      ['Property type', vars.propertyTypeLabel + (p.bhk && p.bhk !== 'NA' ? ` (${p.bhk})` : '')],
      ['Full postal address', addr || BLANK],
      ['Area / configuration', `Carpet area ${v(p.carpetArea)} ${p.areaUnit || 'sq. ft.'}${p.superArea ? `, super area ${p.superArea} ${p.areaUnit}` : ''}; bedrooms ${p.bhk && p.bhk !== 'NA' ? p.bhk[0] : BLANK}; bathrooms ${v(p.bathrooms)}${p.balconies ? `; balconies ${p.balconies}` : ''}`],
      ['Parking', `${p.parking || 'None'}${a.parkingSlot ? `; Slot No. ${a.parkingSlot}` : ''}`],
      ['Included areas / facilities', a.includedAreas || '-'],
      ['Permitted use', 'Residential use only, by the Tenant and listed occupants, subject to society / building rules and law.'],
      ['Permitted occupants', (a.occupants || []).filter(Boolean).map((o, i) => `${i + 1}. ${o}`).join('   ') || v()],
    ],
  });
  if (a.excludedAreas) B.push({ type: 'para', text: `The Premises exclude the following areas / items: ${a.excludedAreas}.` });

  // 3+. Template sections
  tpl.sections.forEach((s, i) => {
    const n = i + 3;
    B.push({ type: 'heading', text: `${n}. ${s.heading}` });
    s.clauses.forEach((c, j) => B.push({ type: 'clause', num: `${n}.${j + 1}`, title: c.title, text: fill(c.text, vars) }));
  });

  // Special conditions
  const n = tpl.sections.length + 3;
  const conds = (a.specialConditions || []).filter((c) => (draft ? c.status !== 'rejected' : c.status === 'accepted'));
  B.push({ type: 'heading', text: `${n}. Special conditions` });
  if (!conds.length) B.push({ type: 'para', text: 'None.' });
  conds.forEach((c, j) => B.push({ type: 'clause', num: `${n}.${j + 1}`, title: '', text: c.text + (draft && c.status !== 'accepted' ? `  [Proposed by ${c.addedBy === 'company' ? settings.companyName : c.addedBy === 'landlord' ? 'Landlord' : 'Tenant'}, awaiting agreement]` : '') }));

  // Signatures
  B.push({ type: 'heading', text: `${n + 1}. Signatures` });
  B.push({ type: 'para', text: 'IN WITNESS WHEREOF, the parties have read and understood this Agreement and signed it voluntarily at the place and on the date first stated above.' });
  const sig = [['LANDLORD / FIRST PARTY', a.landlord?.name], ['TENANT / SECOND PARTY', a.tenant?.name]];
  (a.coLandlords || []).forEach((c) => sig.push(['CO-LANDLORD', c.name]));
  (a.coTenants || []).forEach((c) => sig.push(['CO-TENANT', c.name]));
  sig.push(['WITNESS 1', ''], ['WITNESS 2', '']);
  B.push({ type: 'signatures', items: sig });

  // Annexure A
  B.push({ type: 'pagebreak' });
  B.push({ type: 'heading', text: 'Annexure A – Rent, deposit and charges summary' });
  B.push({
    type: 'table',
    rows: [
      ['Property address', addr || BLANK],
      ['Monthly rent', `${vars.monthlyRent} (${vars.monthlyRentWords} only)`],
      ['Security deposit', `${vars.securityDeposit} (${vars.securityDepositWords} only)`],
      ['Rent due date', `On or before the ${vars.rentDueDayOrdinal} of each month`],
      ['Tenancy term', `From ${vars.startDate} to ${vars.endDate} (${vars.termMonths} months)`],
      ['Lock-in period', a.lockInMonths ? `${a.lockInMonths} months` : 'None'],
      ['Notice period', `${vars.noticeDays} days`],
      ['Society maintenance paid by', vars.maintenanceText.replace(/^the /, '')],
      ['Electricity / water / gas', 'Tenant, on actual consumption'],
      ['Parking', p.parking || 'None'],
      ['Deposit refund deadline', `Within ${vars.depositRefundDays} days of vacant handover`],
      ['Payment account / UPI', [a.paymentAccount?.name, a.paymentAccount?.bank, a.paymentAccount?.accountOrUpi].filter(Boolean).join(' · ') || BLANK],
    ],
  });
  B.push({ type: 'initials' });

  // Annexure B inventory
  B.push({ type: 'heading', text: 'Annexure B – Furniture, fixtures and appliances inventory' });
  B.push({ type: 'para', text: `Furnishing: ${vars.furnishingLabel}. Items not supplied are marked N/A.` });
  const inv = a.inventory?.length ? a.inventory : (p.accessories || []).map((x) => ({ item: x.name, quantity: String(x.quantity || 1), condition: '', remarks: x.remarks || '' }));
  const invRows = [['Main door / internal keys and access cards', '', '', ''], ...inv.map((x) => [x.item, x.quantity, x.condition, x.remarks])];
  B.push({ type: 'table', header: ['Item', 'Quantity / make / model', 'Condition at handover', 'Remarks / photo ref.'], rows: invRows.concat([['Other', '', '', '']]), blankCells: true });
  B.push({ type: 'para', text: 'The parties confirm that the above inventory is accurate to the best of their knowledge on the possession date.' });
  B.push({ type: 'signline' });

  // Annexure C condition
  B.push({ type: 'heading', text: 'Annexure C – Condition report and meter readings' });
  B.push({ type: 'table', rows: ['Walls / paint', 'Flooring / tiles', 'Doors / windows / locks', 'Kitchen / sink / counters', 'Bathrooms / plumbing', 'Electrical points / DB', 'Ceiling / seepage / dampness', 'Balcony / terrace / garden', 'Other pre-existing damage'].map((x) => [x, '']), blankCells: true });
  B.push({ type: 'table', header: ['Meter', 'Meter number', 'Reading', 'Date / time'], rows: [['Electricity', '', '', ''], ['Water', '', '', ''], ['PNG (if any)', '', '', '']], blankCells: true });
  B.push({ type: 'para', text: 'Photo / video references: ' + BLANK });
  B.push({ type: 'signline' });

  // Annexure D documents
  B.push({ type: 'heading', text: 'Annexure D – Document checklist' });
  ['Landlord identity proof', 'Evidence of ownership / authority to let', 'Tenant identity proof', 'Tenant permanent and current address proof', 'Tenant photograph, if required by local process', 'Details of all regular occupants', 'Vehicle details, if parking registration is required', 'Society / RWA tenant registration form, if applicable', 'Emergency contact details (optional)'].forEach((x) => B.push({ type: 'check', text: x }));
  B.push({ type: 'para', text: 'Privacy note: only information reasonably necessary for the tenancy and legal verification is collected; copies are kept securely and not circulated unnecessarily.' });

  // Annexure E police
  B.push({ type: 'heading', text: 'Annexure E – Police / tenant verification record' });
  B.push({ type: 'table', rows: [['Police station / portal', a.policeStation || ''], ['Acknowledgement / reference number', a.policeRef || ''], ['Date submitted', ''], ['Submitted by', 'Landlord / Tenant / Authorised representative'], ['Status / follow-up', '']], blankCells: true });

  // Annexure F handover
  B.push({ type: 'heading', text: 'Annexure F – Move-in / move-out handover' });
  B.push({ type: 'table', rows: ['Move-in date and time', 'Keys handed over (number / type)', 'Access cards / remotes', 'Parking / vehicle details', 'Meter readings recorded (Yes / No)', 'Inventory and photos signed (Yes / No)', 'Move-out date and time', 'All keys / cards returned (Yes / No)', 'Final utility bills settled', 'Damage / deduction statement', 'Security deposit refunded (amount, date, mode)'].map((x) => [x, '']), blankCells: true });
  B.push({ type: 'signline' });

  // Annexure G state checklist
  B.push({ type: 'heading', text: 'Annexure G – Execution checklist' });
  stateKey(p.state, p.city).forEach((k) => B.push({ type: 'clause', num: '', title: STATE_CHECKS[k][0], text: STATE_CHECKS[k][1] }));
  ['Confirm exact state, district, municipal area and police-station jurisdiction.', 'Confirm the applicable stamp value, e-stamp process and who bears the cost.', 'Register the instrument if required by Section 17 of the Registration Act, 1908 or other applicable law.', 'Check whether a Rent Authority filing or tenancy information submission is required.', 'Complete police tenant verification / intimation.', 'Obtain all signatures on the agreement and each annexure; initial corrections and pages.', 'Give each party a complete signed copy and preserve payment proof, photographs and acknowledgements.'].forEach((x) => B.push({ type: 'check', text: x }));

  return B;
}
