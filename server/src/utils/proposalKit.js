// Shared building blocks for proposal PDFs, HTML emails and WhatsApp text.
import fs from 'fs';
import path from 'path';

export const C = { blue: '#1d4ed8', dark: '#0f172a', text: '#1f2937', muted: '#6b7280', light: '#eff6ff', line: '#e5e7eb', green: '#16a34a', amber: '#f59e0b' };
export const M = 50;
export const W = 595.28 - M * 2;

// Replaces {{placeholders}}; unknown ones become blank.
export function fill(text, vars) {
  return String(text || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] ?? '').toString()).replace(/\s+([,.])/g, '$1').replace(/ {2,}/g, ' ');
}

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function pdfHeader(doc, settings, tagline, uploadDir) {
  doc.rect(0, 0, 595.28, 120).fill(C.blue);
  let tx = M;
  if (settings.logoUrl?.startsWith('/uploads/')) {
    const file = path.join(uploadDir, path.basename(settings.logoUrl));
    try {
      if (fs.existsSync(file)) {
        doc.roundedRect(M, 28, 64, 64, 8).fill('#fff');
        doc.image(file, M + 4, 32, { fit: [56, 56], align: 'center', valign: 'center' });
        tx = M + 78;
      }
    } catch { /* unsupported image: skip logo */ }
  }
  doc.fillColor('#fff').font('Helvetica-Bold').fontSize(24).text(settings.companyName, tx, 36, { width: W - (tx - M) });
  if (tagline) doc.font('Helvetica').fontSize(10.5).fillColor('#dbeafe').text(tagline, tx, doc.y + 2, { width: W - (tx - M) });
  doc.font('Helvetica').fontSize(9).fillColor('#dbeafe').text([settings.companyPhone, settings.companyEmail, settings.website].filter(Boolean).join('   |   '), tx, doc.y + 6);
}

export function pdfTitle(doc, title) {
  doc.fillColor(C.dark).font('Helvetica-Bold').fontSize(18).text(title, M, 145);
  const ref = 'Ref: ' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  doc.font('Helvetica').fontSize(9).fillColor(C.muted).text(`${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}   ·   ${ref}`, M, 168);
}

// Light-blue card with up to 4 label/value cells
export function pdfInfoCard(doc, y, cells) {
  doc.roundedRect(M, y, W, 62, 8).fill(C.light);
  const cw = (W - 30) / cells.length;
  cells.forEach(([label, value], i) => {
    const x = M + 15 + cw * i;
    doc.fillColor(C.muted).fontSize(8).font('Helvetica').text(String(label).toUpperCase(), x, y + 13, { width: cw - 6 });
    doc.fillColor(C.dark).fontSize(11).font('Helvetica-Bold').text(value || '-', x, y + 27, { width: cw - 6, height: 30, ellipsis: true });
  });
  doc.x = M;
  doc.y = y + 80;
}

export function pdfSection(doc, text) {
  if (doc.y > 720) doc.addPage();
  doc.moveDown(0.6);
  const y = doc.y;
  doc.rect(M, y + 2, 4, 14).fill(C.blue);
  doc.fillColor(C.dark).font('Helvetica-Bold').fontSize(13).text(text, M + 12, y);
  doc.font('Helvetica').fontSize(10).fillColor(C.text).moveDown(0.5);
  doc.x = M;
}

export function pdfTiles(doc, items) {
  const tileW = (W - 12) / 2;
  const tileH = 46;
  if (doc.y + Math.ceil(items.length / 2) * (tileH + 10) > 780) { doc.addPage(); doc.y = M; }
  let y0 = doc.y;
  items.forEach((w, i) => {
    if (i % 2 === 0 && i > 0) y0 += tileH + 10;
    if (y0 + tileH > 780) { doc.addPage(); y0 = M; }
    const x = M + (i % 2) * (tileW + 12);
    const [head, ...rest] = w.split(':');
    doc.roundedRect(x, y0, tileW, tileH, 6).lineWidth(1).strokeColor(C.line).stroke();
    doc.rect(x, y0, 4, tileH).fill(C.blue);
    doc.fillColor(C.dark).font('Helvetica-Bold').fontSize(10).text(head.trim(), x + 14, y0 + 9, { width: tileW - 24 });
    if (rest.length) doc.fillColor(C.muted).font('Helvetica').fontSize(8.5).text(rest.join(':').trim(), x + 14, doc.y + 1, { width: tileW - 24, height: 22, ellipsis: true });
  });
  doc.x = M;
  doc.y = y0 + tileH + 6;
}

export function pdfSteps(doc, steps) {
  const n = steps.length;
  const sw = W / n;
  if (doc.y > 700) doc.addPage();
  const y0 = doc.y + 4;
  if (n > 1) doc.moveTo(M + sw / 2, y0 + 12).lineTo(M + W - sw / 2, y0 + 12).lineWidth(2).strokeColor('#bfdbfe').stroke();
  steps.forEach((s, i) => {
    const cx = M + sw * i + sw / 2;
    doc.circle(cx, y0 + 12, 12).fill(C.blue);
    doc.fillColor('#fff').font('Helvetica-Bold').fontSize(11).text(String(i + 1), cx - 12, y0 + 6, { width: 24, align: 'center' });
    doc.fillColor(C.text).font('Helvetica').fontSize(8.5).text(s, M + sw * i + 4, y0 + 30, { width: sw - 8, align: 'center' });
  });
  doc.x = M;
  doc.y = y0 + 70;
}

export function pdfBullets(doc, points) {
  doc.font('Helvetica').fontSize(9.5).fillColor(C.text);
  points.forEach((pt) => {
    if (doc.y > 770) doc.addPage();
    const y = doc.y;
    doc.circle(M + 4, y + 5, 2).fill(C.blue);
    doc.fillColor(C.text).text(pt, M + 14, y, { width: W - 14, lineGap: 1.5 });
  });
}

export function pdfCta(doc, title, body, note, link) {
  doc.font('Helvetica').fontSize(10);
  const bodyH = doc.heightOfString(body || '', { width: W - 36 });
  const noteH = note ? doc.font('Helvetica-Bold').heightOfString(note, { width: W - 36 }) + 8 : 0;
  const h = 44 + bodyH + noteH + (link ? 16 : 0) + 6;
  if (doc.y + h > 780) doc.addPage();
  const y = doc.y + 6;
  doc.roundedRect(M, y, W, h, 10).fill(C.blue);
  doc.fillColor('#fff').font('Helvetica-Bold').fontSize(14).text(title, M + 18, y + 14);
  doc.font('Helvetica').fontSize(10).fillColor('#dbeafe').text(body, M + 18, doc.y + 4, { width: W - 36 });
  if (link) doc.fillColor('#fff').font('Helvetica-Bold').text(link, { link, underline: true });
  if (note) doc.fillColor('#fde68a').font('Helvetica-Bold').fontSize(10).text(note, M + 18, doc.y + 6, { width: W - 36 });
  doc.x = M;
  doc.y = y + h + 16;
}

export function pdfSignoff(doc, settings, closing, contacts) {
  if (doc.y > 700) doc.addPage();
  doc.fillColor(C.text).font('Helvetica').fontSize(10).text(closing, M, doc.y, { width: W });
  doc.moveDown(0.6).text('Warm regards,').font('Helvetica-Bold').text(`Team ${settings.companyName}`);
  const list = (contacts || []).filter((c) => c.name || c.phone);
  if (!list.length) return;
  doc.moveDown(0.6);
  const cw = W / Math.min(list.length, 3);
  let cy = doc.y;
  list.forEach((c, i) => {
    if (i && i % 3 === 0) cy += 40;
    const x = M + (i % 3) * cw;
    doc.fillColor(C.muted).font('Helvetica').fontSize(8).text(String(c.department || '').toUpperCase(), x, cy, { width: cw - 10 });
    doc.fillColor(C.dark).font('Helvetica-Bold').fontSize(10).text(c.name || '', x, cy + 11, { width: cw - 10 });
    doc.fillColor(C.text).font('Helvetica').fontSize(9.5).text(c.phone || '', x, cy + 24, { width: cw - 10 });
  });
}

export function pdfFooter(doc, settings) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    doc.moveTo(M, 805).lineTo(M + W, 805).lineWidth(0.5).strokeColor(C.line).stroke();
    doc.fillColor(C.muted).font('Helvetica').fontSize(8)
      .text([settings.companyName, settings.companyPhone, settings.companyEmail, settings.website].filter(Boolean).join('  ·  '), M, 812, { width: W - 60, lineBreak: false })
      .text(`Page ${i + 1} of ${range.count}`, M + W - 60, 812, { width: 60, align: 'right', lineBreak: false });
  }
}

// ---------- HTML email building blocks (inline styles for email clients) ----------
export function htmlEmail(settings, tagline, inner) {
  const site = settings.website ? (settings.website.startsWith('http') ? settings.website : 'https://' + settings.website) : '';
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:${C.text}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:20px 0"><tr><td align="center">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:${C.blue};padding:26px 30px;color:#fff">
<div style="font-size:24px;font-weight:bold">${esc(settings.companyName)}</div>
${tagline ? `<div style="font-size:14px;color:#dbeafe;margin-top:4px">${esc(tagline)}</div>` : ''}
</td></tr>
<tr><td style="padding:26px 30px;font-size:14px;line-height:1.55">${inner}</td></tr>
<tr><td style="background:#f8fafc;padding:16px 30px;font-size:12px;color:${C.muted}">
${esc([settings.companyName, settings.companyPhone, settings.companyEmail].filter(Boolean).join(' · '))}${site ? ` · <a href="${esc(site)}" style="color:${C.blue}">${esc(settings.website)}</a>` : ''}
</td></tr></table></td></tr></table></body></html>`;
}

export const hSection = (title) => `<div style="font-size:17px;font-weight:bold;color:${C.dark};margin:24px 0 10px;border-left:4px solid ${C.blue};padding-left:10px">${esc(title)}</div>`;

export function hInfoCard(cells) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.light};border-radius:8px;margin:6px 0 18px"><tr>${cells
    .map(([l, v]) => `<td style="padding:12px 14px;vertical-align:top"><div style="font-size:11px;color:${C.muted};text-transform:uppercase">${esc(l)}</div><div style="font-size:15px;font-weight:bold;color:${C.dark}">${esc(v || '-')}</div></td>`)
    .join('')}</tr></table>`;
}

export function hTiles(items) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items
    .map((w) => {
      const [head, ...rest] = w.split(':');
      return `<tr><td style="padding:8px 12px;border-left:4px solid ${C.blue};background:#f8fafc"><b style="color:${C.dark}">${esc(head.trim())}</b>${rest.length ? `<br><span style="color:${C.muted};font-size:13px">${esc(rest.join(':').trim())}</span>` : ''}</td></tr><tr><td style="height:6px"></td></tr>`;
    })
    .join('')}</table>`;
}

export function hSteps(steps) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${steps
    .map((s, i) => `<tr><td width="34" style="padding:4px 0"><div style="width:26px;height:26px;border-radius:13px;background:${C.blue};color:#fff;text-align:center;line-height:26px;font-weight:bold">${i + 1}</div></td><td style="padding:4px 0">${esc(s)}</td></tr>`)
    .join('')}</table>`;
}

export const hBullets = (points) => `<ul style="margin:6px 0 10px;padding-left:20px">${points.map((p) => `<li style="margin:3px 0">${esc(p)}</li>`).join('')}</ul>`;

export function hCta(title, body, note, link) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="background:${C.blue};border-radius:10px;padding:18px 20px;color:#fff">
<div style="font-size:17px;font-weight:bold">${esc(title)}</div><div style="color:#dbeafe;margin-top:4px">${esc(body)}</div>
${link ? `<div style="margin-top:12px"><a href="${esc(link)}" style="background:#fff;color:${C.blue};padding:9px 16px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">Register now</a></div>` : ''}
${note ? `<div style="color:#fde68a;font-weight:bold;margin-top:10px">${esc(note)}</div>` : ''}</td></tr></table>`;
}

export function hSignoff(settings, closing, contacts) {
  const list = (contacts || []).filter((c) => c.name || c.phone);
  return `<p>${esc(closing)}</p><p>Warm regards,<br><b>Team ${esc(settings.companyName)}</b></p>${
    list.length
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:13px">${list.map((c) => `<tr><td style="color:${C.muted};padding:2px 14px 2px 0">${esc(c.department)}</td><td style="padding:2px 10px 2px 0"><b>${esc(c.name)}</b></td><td><a href="tel:${esc(String(c.phone).replace(/\s/g, ''))}" style="color:${C.blue}">${esc(c.phone)}</a></td></tr>`).join('')}</table>`
      : ''
  }`;
}

// ---------- WhatsApp text helpers (WhatsApp supports *bold* and _italic_) ----------
export function waContacts(settings, contacts) {
  const out = (contacts || []).filter((c) => c.name || c.phone).map((c) => `${c.department}: ${[c.name, c.phone].filter(Boolean).join(' ')}`);
  [settings.companyPhone && `Customer care: ${settings.companyPhone}`, settings.website && `Website: ${settings.website}`].filter(Boolean).forEach((l) => out.push(l));
  return out;
}
