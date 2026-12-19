// Renter (prospective tenant) proposal: PDF, HTML email body and WhatsApp text.
import PDFDocument from 'pdfkit';
import { C, M, W, fill, esc, pdfHeader, pdfTitle, pdfInfoCard, pdfSection, pdfTiles, pdfSteps, pdfBullets, pdfCta, pdfSignoff, pdfFooter,
  htmlEmail, hSection, hInfoCard, hTiles, hSteps, hBullets, hCta, hSignoff, waContacts } from './proposalKit.js';

const rs = (n) => (n ? 'Rs. ' + Number(n).toLocaleString('en-IN') : '');
const label = (s) => (s ? String(s).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '');
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function renterVars({ lead, property, settings }) {
  return {
    renterName: lead.name,
    propertyTitle: property.title,
    home: [property.bhk !== 'NA' ? property.bhk : '', label(property.furnishing).toLowerCase(), label(property.propertyType).toLowerCase()].filter(Boolean).join(' '),
    society: property.society || property.sector || '',
    city: property.city || '',
    rent: rs(property.expectedRent),
    deposit: rs(property.securityDeposit),
    companyName: settings.companyName,
  };
}

function details(p) {
  return [
    ['Address', [p.unitNumber, p.towerBlock && `Tower ${p.towerBlock}`, p.society, p.sector, p.city, p.state, p.pincode].filter(Boolean).join(', ')],
    ['Type', [label(p.propertyType), p.bhk !== 'NA' ? p.bhk : ''].filter(Boolean).join(', ')],
    ['Furnishing', label(p.furnishing)],
    ['Floor', p.floor ? `${p.floor}${p.totalFloors ? ' of ' + p.totalFloors : ''}` : ''],
    ['Bathrooms', p.bathrooms ?? ''],
    ['Carpet area', p.carpetArea ? `${p.carpetArea} ${p.areaUnit}` : ''],
    ['Parking', p.parking],
    ['Available', p.status === 'available_from' && p.availableFrom ? 'From ' + fmt(p.availableFrom) : label(p.status)],
  ].filter(([, v]) => v !== '' && v != null);
}

function costs(p, settings) {
  const rows = [];
  if (p.purpose !== 'sell') {
    rows.push(['Monthly rent', rs(p.expectedRent)]);
    if (p.maintenance) rows.push(['Maintenance (monthly)', rs(p.maintenance)]);
    rows.push(['Security deposit (refundable)', rs(p.securityDeposit)]);
    if (p.leasePeriodMonths) rows.push(['Lease period', `${p.leasePeriodMonths} months${p.lockInMonths ? `, lock-in ${p.lockInMonths} months` : ''}`]);
  }
  if (p.purpose !== 'lease') rows.push(['Sale price', rs(p.expectedSaleRate)]);
  rows.push(['Our service charge', settings.brokerageRule]);
  return rows.filter(([, v]) => v);
}

const accessories = (p) => (p.accessories || []).map((a) => `${a.name}${a.quantity > 1 ? ' x' + a.quantity : ''}${a.remarks ? ' (' + a.remarks + ')' : ''}`);
const link = (p) => `${process.env.PUBLIC_SITE_URL || ''}/p/${p.code}`;
const cells = (p, v) => [['Prepared for', v.renterName], ['Property', p.bhk !== 'NA' ? `${p.bhk} ${label(p.propertyType)}` : label(p.propertyType)], ['Society', v.society], p.purpose === 'sell' ? ['Price', rs(p.expectedSaleRate)] : ['Rent / month', v.rent]];

export function renterProposalText({ lead, property: p, settings }) {
  const t = settings.renterProposal;
  const v = renterVars({ lead, property: p, settings });
  const L = [fill(t.greeting, v), '', fill(t.intro, v), '', `🏠 *${p.title}*`];
  details(p).forEach(([k, val]) => L.push(`${k}: ${val}`));
  if (accessories(p).length) L.push(`Included: ${accessories(p).join(', ')}`);
  L.push('', '💰 *Costs*');
  costs(p, settings).forEach(([k, val]) => L.push(`${k}: ${val}`));
  if (t.whyUs?.length) { L.push('', `*Why rent with ${settings.companyName}*`); t.whyUs.forEach((w) => L.push('✅ ' + fill(w, v))); }
  if (t.steps?.length) { L.push('', '*Next steps*'); t.steps.forEach((s, i) => L.push(`${i + 1}. ${fill(s, v)}`)); }
  if (settings.proposalTerms?.length) { L.push('', '*Terms*'); settings.proposalTerms.forEach((x, i) => L.push(`${i + 1}. ${x}`)); }
  L.push('', `📸 Photos and details: ${link(p)}`, '', fill(t.closing, v), '', `Team ${settings.companyName}`, ...waContacts(settings, settings.ownerProposal?.contacts));
  return L.join('\n');
}

export function renterProposalHtml({ lead, property: p, settings }) {
  const t = settings.renterProposal;
  const v = renterVars({ lead, property: p, settings });
  const table = (rows, highlight) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows.map(([k, val], i) => `<tr style="background:${i % 2 ? '#fff' : '#f8fafc'}"><td style="padding:7px 10px;color:${C.muted};width:45%">${esc(k)}</td><td style="padding:7px 10px;${highlight && i === 0 ? `font-weight:bold;color:${C.blue}` : ''}">${esc(val)}</td></tr>`).join('')}</table>`;
  const inner = `<div style="font-size:20px;font-weight:bold;color:${C.dark}">${esc(p.title)}</div>
${hInfoCard(cells(p, v))}
<p><b>${esc(fill(t.greeting, v))}</b></p><p>${esc(fill(t.intro, v))}</p>
<p><a href="${esc(link(p))}" style="background:${C.blue};color:#fff;padding:9px 16px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">View photos and details</a></p>
${hSection('Property details')}${table(details(p))}
${accessories(p).length ? `<p style="margin-top:10px"><b>Included:</b> ${esc(accessories(p).join(', '))}</p>` : ''}
${hSection('Costs')}${table(costs(p, settings), true)}
${t.whyUs?.length ? hSection(`Why rent with ${settings.companyName}`) + hTiles(t.whyUs.map((w) => fill(w, v))) : ''}
${t.steps?.length ? hSection('Next steps') + hSteps(t.steps.map((s) => fill(s, v))) : ''}
${settings.proposalTerms?.length ? hSection('Terms and conditions') + hBullets(settings.proposalTerms) : ''}
${hCta('Like this home?', fill(t.closing, v), '', '')}
${hSignoff(settings, 'For any questions, call or WhatsApp us anytime.', settings.ownerProposal?.contacts)}`;
  return htmlEmail(settings, fill(t.tagline, v), inner);
}

export function buildProposalPdf({ lead, property: p, settings, uploadDir }) {
  const t = settings.renterProposal;
  const v = renterVars({ lead, property: p, settings });
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: M, bufferPages: true, info: { Title: `${settings.companyName} - Proposal ${p.code}` } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    pdfHeader(doc, settings, fill(t.tagline, v), uploadDir || 'uploads');
    pdfTitle(doc, p.title);
    pdfInfoCard(doc, 190, cells(p, v));
    doc.font('Helvetica-Bold').fontSize(11).fillColor(C.dark).text(fill(t.greeting, v));
    doc.moveDown(0.4).font('Helvetica').fontSize(10).fillColor(C.text).text(fill(t.intro, v), { width: W, lineGap: 2 });
    doc.fillColor(C.blue).text('View photos and details online', { link: link(p), underline: true });

    const kv = (rows, highlight) => {
      let y = doc.y;
      rows.forEach(([k, val], i) => {
        doc.font('Helvetica').fontSize(9.5);
        const h = Math.max(20, doc.heightOfString(String(val), { width: W / 2 - 10 }) + 10);
        if (y + h > 780) { doc.addPage(); y = M; }
        if (i % 2 === 0) doc.rect(M, y, W, h).fill('#f8fafc');
        doc.fillColor(C.muted).text(k, M + 10, y + 5, { width: W / 2 - 20 });
        doc.fillColor(highlight && i === 0 ? C.blue : C.text).font(highlight && i === 0 ? 'Helvetica-Bold' : 'Helvetica').text(String(val), M + W / 2, y + 5, { width: W / 2 - 10 });
        y += h;
      });
      doc.x = M; doc.y = y + 4;
    };
    pdfSection(doc, 'Property details');
    kv(details(p));
    if (accessories(p).length) doc.font('Helvetica-Bold').fillColor(C.text).fontSize(9.5).text('Included: ', M, doc.y + 4, { continued: true }).font('Helvetica').text(accessories(p).join(', '), { width: W });
    pdfSection(doc, 'Costs');
    kv(costs(p, settings), true);
    if (t.whyUs?.length) { pdfSection(doc, `Why rent with ${settings.companyName}`); pdfTiles(doc, t.whyUs.map((w) => fill(w, v))); }
    if (t.steps?.length) { pdfSection(doc, 'Next steps'); pdfSteps(doc, t.steps.map((s) => fill(s, v))); }
    if (settings.proposalTerms?.length) { pdfSection(doc, 'Terms and conditions'); pdfBullets(doc, settings.proposalTerms); doc.moveDown(0.5); }
    pdfCta(doc, 'Like this home?', fill(t.closing, v), '', '');
    pdfSignoff(doc, settings, 'For any questions, call or WhatsApp us anytime.', settings.ownerProposal?.contacts);
    pdfFooter(doc, settings);
    doc.end();
  });
}
