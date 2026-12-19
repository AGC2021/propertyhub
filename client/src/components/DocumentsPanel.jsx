import { useEffect, useState } from 'react';
import { api, fmtDateTime, openPdf } from '../api';
import { useAuth } from '../auth';

export const KYC_BADGE = { verified: ['green', 'Verified'], submitted: ['blue', 'Submitted'], incomplete: ['orange', 'Incomplete'], not_started: ['gray', 'Not started'] };
const STATE = { verified: ['green', '✓'], pending: ['blue', 'Pending check'], rejected: ['red', 'Rejected'], missing: ['gray', 'Missing'] };
const STATUS_COLOR = { verified: 'green', pending: 'blue', rejected: 'red' };

// KYC / ownership documents for one lead (renter) or one property (owner)
export default function DocumentsPanel({ lead, property, title }) {
  const { user } = useAuth();
  const isStaff = ['superadmin', 'manager', 'employee', 'partner'].includes(user.role);
  const [d, setD] = useState(null);
  const [types, setTypes] = useState({});
  const [f, setF] = useState({ docType: '', docNumber: '', note: '', file: null });
  const [msg, setMsg] = useState(null);
  const [share, setShare] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = lead ? `lead=${lead}` : `property=${property}`;
  const load = () => api('/documents?' + q).then(setD).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); api('/documents/types').then((t) => setTypes(t.types)); }, [q]);
  if (!d) return <div className="card"><h3>{title}</h3><p className="muted small">{msg?.text || 'Loading...'}</p></div>;

  const party = d.party;
  const typeOptions = Object.entries(types).filter(([, v]) => (party === 'owner' ? !['photo', 'employment'].includes(v.group) : !['ownership', 'property_bill'].includes(v.group)));
  const run = async (fn, ok) => { setMsg(null); try { const r = await fn(); await load(); if (ok) setMsg({ ok: true, text: ok }); return r; } catch (e) { setMsg({ ok: false, text: e.message }); } };
  const upload = async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append(lead ? 'lead' : 'property', lead || property);
    ['docType', 'docNumber', 'note'].forEach((k) => form.append(k, f[k]));
    form.append('file', f.file);
    setBusy(true);
    await run(() => api('/documents', { method: 'POST', form }), 'Uploaded');
    setBusy(false);
    setF({ docType: '', docNumber: '', note: '', file: null });
    e.target.reset();
  };
  const [bc, bt] = KYC_BADGE[d.summary.status];

  return (
    <div className="card grid" style={{ gap: 10 }}>
      <div className="row"><h3 style={{ margin: 0 }}>{title}</h3><span className={'badge ' + bc}>{bt}</span></div>
      <div className="row">{d.summary.groups.map((g) => <span key={g.group} className={'badge ' + STATE[g.state][0]} title={g.state}>{g.label}: {STATE[g.state][1]}</span>)}</div>
      {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}

      {d.documents.length > 0 && (
        <table><tbody>{d.documents.map((x) => (
          <tr key={x._id}>
            <td><b>{types[x.docType]?.label || x.docType}</b>{x.docNumberLast4 && <span className="muted small"> · ending {x.docNumberLast4}</span>}
              <div className="small muted">{x.uploadedVia === 'link' ? 'Uploaded by ' + (party === 'owner' ? 'owner' : 'renter') : 'Uploaded by staff'} · {fmtDateTime(x.createdAt)}{x.note ? ' · ' + x.note : ''}</div>
              {x.status === 'rejected' && <div className="small" style={{ color: 'var(--red)' }}>Rejected: {x.rejectReason}</div>}
              {x.status === 'verified' && x.verifiedBy && <div className="small muted">Verified by {x.verifiedBy.name}</div>}</td>
            <td><span className={'badge ' + STATUS_COLOR[x.status]}>{x.status}</span></td>
            <td style={{ whiteSpace: 'nowrap' }}>
              <button className="btn sm ghost" onClick={() => openPdf(`/documents/${x._id}/file`).catch((e) => setMsg({ ok: false, text: e.message }))}>View</button>
              {isStaff && x.status !== 'verified' && <button className="btn sm green" onClick={() => run(() => api(`/documents/${x._id}`, { method: 'PATCH', body: { status: 'verified' } }))}>Verify</button>}
              {isStaff && x.status !== 'rejected' && <button className="btn sm ghost" onClick={() => { const reason = prompt('Why is it rejected? (shown to the person)', 'Photo is blurred, please upload a clear copy'); if (reason) run(() => api(`/documents/${x._id}`, { method: 'PATCH', body: { status: 'rejected', rejectReason: reason } })); }}>Reject</button>}
              <button className="btn sm ghost" onClick={() => confirm('Delete this document?') && run(() => api(`/documents/${x._id}`, { method: 'DELETE' }))}>×</button>
            </td>
          </tr>
        ))}</tbody></table>
      )}

      <form className="row" onSubmit={upload}>
        <select required value={f.docType} onChange={(e) => setF({ ...f, docType: e.target.value })} style={{ width: 230 }}>
          <option value="">Document type</option>{typeOptions.map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <input placeholder="Number (only last 4 kept)" value={f.docNumber} onChange={(e) => setF({ ...f, docNumber: e.target.value })} style={{ width: 190 }} />
        <input required type="file" accept="image/*,application/pdf" onChange={(e) => setF({ ...f, file: e.target.files[0] })} style={{ width: 230 }} />
        <button className="btn sm" disabled={busy}>{busy ? 'Uploading...' : 'Upload'}</button>
      </form>

      {isStaff && (
        <div className="grid" style={{ gap: 6 }}>
          <div className="row">
            <button className="btn sm secondary" onClick={() => run(() => api('/documents/link', { method: 'POST', body: { [lead ? 'lead' : 'property']: lead || property, send: true } }).then(setShare))}>Send upload link to {party === 'owner' ? 'owner' : 'renter'}</button>
            {share?.whatsapp && <a className="btn sm green" href={share.whatsapp} target="_blank" rel="noreferrer">WhatsApp link</a>}
            {share && <span className="small muted">{share.email.sent ? 'Emailed' : 'Email not sent: ' + share.email.reason}</span>}
          </div>
          {(share?.link || d.uploadLink) && <input readOnly value={share?.link || d.uploadLink} onFocus={(e) => e.target.select()} />}
        </div>
      )}
      <p className="small muted" style={{ margin: 0 }}>Files are stored privately and are only visible to logged-in staff. Only the last 4 digits of ID numbers are kept.</p>
    </div>
  );
}
