// Owner service proposal: PDF, HTML email body and WhatsApp text from the same template.
import PDFDocument from 'pdfkit';
import { C, M, W, fill, esc, pdfHeader, pdfTitle, pdfInfoCard, pdfSection, pdfTiles, pdfSteps, pdfBullets, pdfCta, pdfSignoff, pdfFooter,
  htmlEmail, hSection, hInfoCard, hTiles, hSteps, hBullets, hCta, hSignoff, waContacts } from './proposalKit.js';

export { fill };

export function ownerVars({ property, owner, settings }) {
  const o = owner || property?.owner || {};
  return {
    ownerName: o.name || 'Owner',
    unitNumber: [property?.unitNumber || owner?.unitNumber, property?.towerBlock && `Tower ${property.towerBlock}`].filter(Boolean).join(', '),
    towerBlock: property?.towerBlock || '',
    society: property?.society || owner?.society || '',
    sector: property?.sector || '',
    city: property?.city || owner?.city || '',
    rent: property?.expectedRent ? 'Rs. ' + property.expectedRent.toLocaleString('en-IN') : '',
    companyName: settings.companyName,
  };
}

const chargeText = (o, v) => fill(o.charge, v) + (o.chargeNote ? ` (${fill(o.chargeNote, v)})` : '');
const infoCells = (v) => [['Prepared for', v.ownerName], ['Property', v.unitNumber], ['Society', v.society], v.rent ? ['Expected rent', v.rent] : ['City', v.city]];

export function ownerProposalText(settings, v) {
  const t = settings.ownerProposal;
  const L = [fill(t.greeting, v), '', fill(t.intro, v), ''];
  if (t.whyUs?.length) {
    L.push(`*Why owners choose ${settings.companyName}*`);
    t.whyUs.forEach((w) => L.push('✅ ' + fill(w, v)));
    L.push('');
  }
  L.push('*Our plans*');
  t.options.forEach((o, i) => {
    L.push('', `*${i + 1}. ${fill(o.title, v)}*${o.recommended ? ' ⭐ Most popular' : ''}`, `💰 ${chargeText(o, v)}`);
    if (o.bestFor) L.push(`👤 Best for: ${fill(o.bestFor, v)}`);
    o.points.forEach((pt) => L.push('• ' + fill(pt, v)));
  });
  if (t.steps?.length) {
    L.push('', '*How it works*');
    t.steps.forEach((s, i) => L.push(`${i + 1}. ${fill(s, v)}`));
  }
  L.push('', '*Get started*', fill(t.howToRegister, v));
  if (t.registerLink) L.push(t.registerLink);
  if (t.note) L.push('', `_${fill(t.note, v)}_`);
  L.push('', fill(t.closing, v), '', `Team ${settings.companyName}`, ...waContacts(settings, t.contacts));
  return L.join('\n');
}

export function ownerProposalHtml(settings, v) {
  const t = settings.ownerProposal;
  const plans = t.options
    .map((o) => `<td valign="top" style="border:${o.recommended ? 2 : 1}px solid ${o.recommended ? C.blue : C.line};border-radius:8px;padding:12px;text-align:center;width:${Math.floor(100 / t.options.length)}%">
${o.recommended ? `<div style="background:${C.amber};color:#fff;font-size:10px;font-weight:bold;border-radius:9px;padding:2px 8px;display:inline-block;margin-bottom:6px">MOST POPULAR</div><br>` : ''}
<b style="font-size:15px;color:${C.dark}">${esc(o.shortName || o.title)}</b><br>
<b style="color:${C.blue}">${esc(fill(o.charge, v))}</b><br><span style="font-size:11px;color:${C.muted}">${esc(fill(o.chargeNote, v))}</span>
${o.bestFor ? `<div style="font-size:12px;margin-top:8px;color:${C.text}">Best for: ${esc(fill(o.bestFor, v))}</div>` : ''}</td>`)
    .join('<td width="8"></td>');
  const compare = t.comparison?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;border-collapse:collapse">
<tr style="background:${C.dark};color:#fff"><td style="padding:8px">What you get</td>${t.options.map((o) => `<td align="center" style="padding:8px">${esc(o.shortName || o.code)}</td>`).join('')}</tr>
${t.comparison.map((r, i) => `<tr style="background:${i % 2 ? '#fff' : '#f8fafc'}"><td style="padding:7px 8px">${esc(fill(r.feature, v))}</td>${t.options.map((o) => `<td align="center" style="color:${r.includedIn?.includes(o.code) ? C.green : '#cbd5e1'};font-weight:bold">${r.includedIn?.includes(o.code) ? '✔' : '–'}</td>`).join('')}</tr>`).join('')}
</table>`
    : '';
  const scope = t.options.map((o) => `<div style="margin-top:14px"><b style="color:${C.blue}">${esc(fill(o.title, v))}</b><br><i style="color:${C.muted};font-size:13px">Service charge: ${esc(chargeText(o, v))}${o.summary ? ' · ' + esc(fill(o.summary, v)) : ''}</i>${hBullets(o.points.map((p) => fill(p, v)))}</div>`).join('');

  const inner = `<div style="font-size:20px;font-weight:bold;color:${C.dark}">Rental Service Proposal</div>
${hInfoCard(infoCells(v))}
<p><b>${esc(fill(t.greeting, v))}</b></p><p>${esc(fill(t.intro, v))}</p>
${t.whyUs?.length ? hSection(`Why owners choose ${settings.companyName}`) + hTiles(t.whyUs.map((w) => fill(w, v))) : ''}
${t.steps?.length ? hSection('How it works') + hSteps(t.steps.map((s) => fill(s, v))) : ''}
${hSection('Choose your plan')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${plans}</tr></table>
${compare ? hSection('Compare plans') + compare : ''}
${hSection('Scope of services')}${scope}
${hCta('Get started today', fill(t.howToRegister, v), fill(t.note, v), t.registerLink)}
${hSignoff(settings, fill(t.closing, v), t.contacts)}`;
  return htmlEmail(settings, fill(t.tagline, v), inner);
}

function check(doc, x, y, on) {
  if (on) {
    doc.save().circle(x, y, 7).fill(C.green);
    doc.moveTo(x - 3.2, y + 0.2).lineTo(x - 0.8, y + 2.8).lineTo(x + 3.6, y - 2.6).lineWidth(1.6).strokeColor('#fff').stroke().restore();
  } else {
    doc.save().moveTo(x - 4, y).lineTo(x + 4, y).lineWidth(1.2).strokeColor('#cbd5e1').stroke().restore();
  }
}

export function buildOwnerProposalPdf({ settings, vars: v, uploadDir }) {
  const t = settings.ownerProposal;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: M, bufferPages: true, info: { Title: `${settings.companyName} - Service Proposal` } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    pdfHeader(doc, settings, fill(t.tagline, v), uploadDir);
    pdfTitle(doc, 'Rental Service Proposal');
    pdfInfoCard(doc, 190, infoCells(v));
    doc.font('Helvetica-Bold').fontSize(11).fillColor(C.dark).text(fill(t.greeting, v));
    doc.moveDown(0.4).font('Helvetica').fontSize(10).fillColor(C.text).text(fill(t.intro, v), { width: W, lineGap: 2 });
    doc.moveDown(0.5);
    if (t.whyUs?.length) { pdfSection(doc, `Why owners choose ${settings.companyName}`); pdfTiles(doc, t.whyUs.map((w) => fill(w, v))); }
    if (t.steps?.length) { pdfSection(doc, 'How it works'); pdfSteps(doc, t.steps.map((s) => fill(s, v))); }

    // Plans side by side
    doc.addPage();
    pdfSection(doc, 'Choose your plan');
    const opts = t.options;
    const gap = 10;
    const ow = (W - gap * (opts.length - 1)) / opts.length;
    const oy = doc.y + 6;
    const oh = 140;
    opts.forEach((o, i) => {
      const x = M + i * (ow + gap);
      const rec = !!o.recommended;
      doc.roundedRect(x, oy, ow, oh, 8).lineWidth(rec ? 2 : 1).strokeColor(rec ? C.blue : C.line).stroke();
      if (rec) {
        doc.roundedRect(x + ow / 2 - 45, oy - 9, 90, 18, 9).fill(C.amber);
        doc.fillColor('#fff').font('Helvetica-Bold').fontSize(8).text('MOST POPULAR', x + ow / 2 - 45, oy - 4, { width: 90, align: 'center' });
      }
      doc.fillColor(C.dark).font('Helvetica-Bold').fontSize(12.5).text(o.shortName || o.title, x + 10, oy + 16, { width: ow - 20, align: 'center' });
      doc.fillColor(C.blue).font('Helvetica-Bold').fontSize(10.5).text(fill(o.charge, v), x + 10, doc.y + 6, { width: ow - 20, align: 'center' });
      if (o.chargeNote) doc.fillColor(C.muted).font('Helvetica').fontSize(8).text(fill(o.chargeNote, v), x + 10, doc.y + 1, { width: ow - 20, align: 'center' });
      if (o.bestFor) {
        doc.moveTo(x + 14, oy + 92).lineTo(x + ow - 14, oy + 92).lineWidth(0.5).strokeColor(C.line).stroke();
        doc.fillColor(C.muted).font('Helvetica').fontSize(8).text('BEST FOR', x + 10, oy + 99, { width: ow - 20, align: 'center' });
        doc.fillColor(C.text).fontSize(9).text(fill(o.bestFor, v), x + 10, oy + 110, { width: ow - 20, align: 'center', height: 26, ellipsis: true });
      }
    });
    doc.x = M; doc.y = oy + oh + 14;

    // Comparison table
    if (t.comparison?.length) {
      pdfSection(doc, 'Compare plans');
      const fw = W - opts.length * 80;
      let y = doc.y;
      doc.rect(M, y, W, 24).fill(C.dark);
      doc.fillColor('#fff').font('Helvetica-Bold').fontSize(9).text('What you get', M + 10, y + 8, { width: fw - 10 });
      opts.forEach((o, i) => doc.text(o.shortName || o.code, M + fw + i * 80, y + 8, { width: 80, align: 'center' }));
      y += 24;
      t.comparison.forEach((row, r) => {
        const h = 22;
        if (y + h > 780) { doc.addPage(); y = M; }
        if (r % 2 === 0) doc.rect(M, y, W, h).fill('#f8fafc');
        doc.fillColor(C.text).font('Helvetica').fontSize(9).text(fill(row.feature, v), M + 10, y + 7, { width: fw - 14, height: h - 6, ellipsis: true });
        opts.forEach((o, i) => check(doc, M + fw + i * 80 + 40, y + h / 2, row.includedIn?.includes(o.code)));
        y += h;
      });
      doc.rect(M, y, W, 24).fill(C.light);
      doc.fillColor(C.dark).font('Helvetica-Bold').fontSize(9).text('Service charge', M + 10, y + 8);
      opts.forEach((o, i) => doc.fillColor(C.blue).fontSize(8).text(fill(o.charge, v), M + fw + i * 80 + 2, y + 5, { width: 76, align: 'center' }));
      doc.x = M; doc.y = y + 34;
    }

    pdfSection(doc, 'Scope of services');
    opts.forEach((o) => {
      if (doc.y > 690) doc.addPage();
      doc.fillColor(C.blue).font('Helvetica-Bold').fontSize(11).text(fill(o.title, v), M);
      doc.fillColor(C.muted).font('Helvetica-Oblique').fontSize(9).text(`Service charge: ${chargeText(o, v)}${o.summary ? '  ·  ' + fill(o.summary, v) : ''}`, { width: W });
      doc.moveDown(0.3);
      pdfBullets(doc, o.points.map((p) => fill(p, v)));
      doc.moveDown(0.8);
    });

    pdfCta(doc, 'Get started today', fill(t.howToRegister, v), fill(t.note, v), t.registerLink);
    pdfSignoff(doc, settings, fill(t.closing, v), t.contacts);
    pdfFooter(doc, settings);
    doc.end();
  });
}
