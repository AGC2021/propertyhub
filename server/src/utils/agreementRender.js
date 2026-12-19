import { AlignmentType, BorderStyle, Document, Footer, Header, Packer, PageBreak, PageNumber, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import { esc } from './proposalKit.js';

const FONT = 'Calibri';
const run = (text, opts = {}) => new TextRun({ text, font: FONT, size: opts.size || 21, bold: opts.bold, italics: opts.italics, color: opts.color });
const border = { style: BorderStyle.SINGLE, size: 4, color: '999999' };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(text, { bold, width, shade } = {}) {
  return new TableCell({
    borders,
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: shade ? { fill: shade } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ children: [run(text || ' ', { bold, size: 20 })] })],
  });
}

function table(b) {
  const rows = [];
  if (b.header) rows.push(new TableRow({ tableHeader: true, children: b.header.map((h) => cell(h, { bold: true, shade: 'E8EEF9', width: Math.floor(100 / b.header.length) })) }));
  b.rows.forEach((r) => rows.push(new TableRow({ height: b.blankCells ? { value: 400, rule: 'atLeast' } : undefined, children: r.map((c, i) => cell(c, { bold: !b.header && i === 0, width: !b.header ? (i === 0 ? 32 : 68) : Math.floor(100 / r.length) })) })));
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows });
}

const sp = (after = 120) => ({ spacing: { after, line: 276 } });

export async function agreementDocx(blocks, { number, companyName, draft }) {
  const children = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'note':
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, ...sp(200), children: [run(b.text, { bold: true, color: 'B91C1C', size: 18 })] }));
        break;
      case 'title':
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, ...sp(60), children: [run(b.text, { bold: true, size: 32 })] }));
        break;
      case 'subtitle':
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, ...sp(240), children: [run(b.text, { italics: true, size: 20, color: '555555' })] }));
        break;
      case 'heading':
        children.push(new Paragraph({ keepNext: true, spacing: { before: 240, after: 120 }, children: [run(b.text.toUpperCase(), { bold: true, size: 22, color: '1D4ED8' })] }));
        break;
      case 'para':
        children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, ...sp(), children: [run(b.text)] }));
        break;
      case 'clause':
        children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, ...sp(), children: [run(`${b.num ? b.num + '  ' : ''}${b.title ? b.title + '. ' : ''}`, { bold: true }), run(b.text)] }));
        break;
      case 'check':
        children.push(new Paragraph({ ...sp(60), children: [run('☐  ' + b.text)] }));
        break;
      case 'table':
        children.push(table(b), new Paragraph({ ...sp(120), children: [] }));
        break;
      case 'signatures':
        b.items.forEach(([role, name]) => {
          children.push(new Paragraph({ keepNext: true, spacing: { before: 280, after: 40 }, children: [run(role, { bold: true })] }));
          children.push(new Paragraph({ ...sp(40), children: [run(`Name: ${name || '__________________________'}`)] }));
          if (role.startsWith('WITNESS')) children.push(new Paragraph({ ...sp(40), children: [run('Address: __________________________   ID type / last 4 digits: ________')] }));
          children.push(new Paragraph({ ...sp(40), children: [run('Signature: ______________________     Date: ________________')] }));
        });
        break;
      case 'initials':
        children.push(new Paragraph({ ...sp(200), children: [run('Landlord initials: __________        Tenant initials: __________')] }));
        break;
      case 'signline':
        children.push(new Paragraph({ ...sp(200), children: [run('Landlord signature: ________________    Tenant signature: ________________    Date: ____/____/20____')] }));
        break;
      case 'pagebreak':
        children.push(new Paragraph({ children: [new PageBreak()] }));
        break;
    }
  }
  const doc = new Document({
    creator: companyName,
    title: `Rent Agreement ${number}`,
    sections: [
      {
        properties: { page: { margin: { top: 1300, bottom: 1100, left: 1100, right: 1100 } } },
        headers: draft ? { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run('DRAFT', { bold: true, color: 'B91C1C', size: 18 })] })] }) } : undefined,
        footers: {
          default: new Footer({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run(`Agreement No. ${number}  ·  Page `, { size: 16, color: '777777' }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '777777', font: FONT }), run(' of ', { size: 16, color: '777777' }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '777777', font: FONT }), run('     Landlord initials ______   Tenant initials ______', { size: 16, color: '777777' })] })],
          }),
        },
        children,
      },
    ],
  });
  return Packer.toBuffer(doc);
}

export function agreementHtml(blocks) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'note': return `<p class="ag-note">${esc(b.text)}</p>`;
        case 'title': return `<h1 class="ag-title">${esc(b.text)}</h1>`;
        case 'subtitle': return `<p class="ag-sub">${esc(b.text)}</p>`;
        case 'heading': return `<h3 class="ag-h">${esc(b.text)}</h3>`;
        case 'para': return `<p>${esc(b.text)}</p>`;
        case 'clause': return `<p><b>${esc(b.num ? b.num + ' ' : '')}${esc(b.title ? b.title + '. ' : '')}</b>${esc(b.text)}</p>`;
        case 'check': return `<p>☐ ${esc(b.text)}</p>`;
        case 'table': return `<table class="ag-table">${b.header ? `<tr>${b.header.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>` : ''}${b.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 && !b.header ? `<th>${esc(c)}</th>` : `<td>${esc(c) || '&nbsp;'}</td>`)).join('')}</tr>`).join('')}</table>`;
        case 'signatures': return b.items.map(([r, n]) => `<p><b>${esc(r)}</b><br>Name: ${esc(n || '________')}<br>Signature: ____________</p>`).join('');
        case 'pagebreak': return '<hr>';
        default: return '';
      }
    })
    .join('\n');
}

// Police verification / tenant information letter addressed to the SHO
export async function policeLetterDocx({ agreement: a, property: p, settings, idProofs }) {
  const addr = [p.unitNumber, p.floor && `Floor ${p.floor}`, p.towerBlock && `Tower ${p.towerBlock}`, p.society, p.sector, p.city, p.state, p.pincode].filter(Boolean).join(', ');
  const d = (x) => (x ? new Date(x).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '____/____/20____');
  const P = (text, o = {}) => new Paragraph({ alignment: o.align, ...sp(o.after ?? 120), children: [run(text, o)] });
  const t = a.tenant || {};
  const l = a.landlord || {};
  const rows = [
    ['Tenant name', t.name], ['Son / daughter / spouse of', t.relation], ['Age', t.age ? String(t.age) : ''], ['Mobile', t.mobile], ['Email', t.email],
    ['Permanent address', t.permanentAddress], ['Previous / current address', t.currentAddress], ['ID proof', idProofs || (t.pan ? `PAN ${t.pan}` : '')],
    ['Other occupants', (a.occupants || []).filter(Boolean).join(', ')], ['Rented premises', addr], ['Tenancy period', `${d(a.startDate)} to ${d(a.endDate)}`], ['Monthly rent', a.monthlyRent ? '₹' + a.monthlyRent.toLocaleString('en-IN') : ''],
    ['Owner name', l.name], ['Owner mobile', l.mobile], ['Owner address', l.permanentAddress],
  ];
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1200, bottom: 1100, left: 1200, right: 1200 } } },
      children: [
        P(`Date: ${d(new Date())}`, { align: AlignmentType.RIGHT }),
        P('To,', { after: 0 }), P('The Station House Officer (SHO)', { after: 0 }), P(`Police Station: ${a.policeStation || '______________________'}`, { after: 0 }), P(`${p.city || ''}${p.state ? ', ' + p.state : ''}`, { after: 240 }),
        P(`Subject: Intimation of tenant details for police verification – ${addr}`, { bold: true, after: 240 }),
        P('Respected Sir / Madam,'),
        P(`I, ${l.name || '______________'}, owner of the above premises, hereby inform you that I have let out the premises to the tenant whose details are given below, under Rent Agreement No. ${a.number}. I request you to kindly carry out the tenant verification as per the applicable procedure. Copies of the tenant’s identity and address proof and photograph are enclosed.`),
        new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rows.map(([k, val]) => new TableRow({ children: [cell(k, { bold: true, width: 35 }), cell(val || '')] })) }),
        P(' '),
        P('Enclosures: (1) Tenant identity proof  (2) Tenant address proof  (3) Tenant photograph  (4) Copy of rent agreement  (5) Owner identity proof'),
        P('I confirm that the above information is true to the best of my knowledge.', { after: 480 }),
        P('Signature of owner: ______________________', { after: 60 }), P(`Name: ${l.name || '______________'}`, { after: 60 }), P(`Mobile: ${l.mobile || '______________'}`, { after: 360 }),
        P('Signature of tenant: ______________________', { after: 60 }), P(`Name: ${t.name || '______________'}`, { after: 360 }),
        P(`Prepared by ${settings.companyName}. Many police districts now accept tenant verification online; use the official portal or form for the jurisdiction if one is prescribed.`, { size: 16, color: '777777', italics: true }),
      ],
    }],
  });
  return Packer.toBuffer(doc);
}
