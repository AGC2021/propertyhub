import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, inr, label, fmtDateTime, openPdf } from '../../api';
import { LEAD_STAGES } from '../../constants';
import DocumentsPanel from '../../components/DocumentsPanel';

export default function LeadDetail() {
  const { id } = useParams();
  const [l, setL] = useState(null);
  const [props, setProps] = useState([]);
  const [note, setNote] = useState({ type: 'call', text: '', followUpAt: '' });
  const [close, setClose] = useState({ agreementSigned: undefined, depositPaid: false, depositAmount: '', dealValue: '', companyRevenue: '' });
  const [msg, setMsg] = useState(null);
  const [wa, setWa] = useState('');
  const [agreements, setAgreements] = useState([]);
  const nav = useNavigate();

  const load = () => api('/leads/' + id).then(setL).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); api('/properties').then(setProps).catch(() => {}); api('/agreements?lead=' + id).then(setAgreements).catch(() => {}); }, [id]);
  if (!l) return <p>{msg?.text || 'Loading...'}</p>;

  const run = async (fn, okText) => {
    setMsg(null);
    try { const r = await fn(); await load(); if (okText) setMsg({ ok: true, text: typeof okText === 'function' ? okText(r) : okText }); return r; }
    catch (e) { setMsg({ ok: false, text: e.message }); }
  };
  const update = (body) => run(() => api('/leads/' + id, { method: 'PUT', body }), 'Saved');
  const rp = l.renterProfile || {};
  const setRp = (k) => (e) => setL({ ...l, renterProfile: { ...rp, [k]: e.target.value } });
  const isClosed = l.stage === 'closed';

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="row">
        <h2 style={{ margin: 0 }}>{l.name}</h2>
        <a href={`tel:${l.phone}`}>{l.phone}</a>{l.email && <a href={`mailto:${l.email}`}>{l.email}</a>}
        <div className="spacer" />
        <select value={l.stage} disabled={isClosed} onChange={(e) => update({ stage: e.target.value })} style={{ width: 190 }}>
          {LEAD_STAGES.filter((s) => s !== 'closed' || isClosed).map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>
      {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}

      <div className="grid two" style={{ alignItems: 'start' }}>
        <div className="card grid" style={{ gap: 10 }}>
          <h3>Property and proposal</h3>
          <select value={l.property?._id || ''} onChange={(e) => update({ property: e.target.value || null })}>
            <option value="">No property selected</option>
            {props.map((p) => <option key={p._id} value={p._id}>{p.code} · {p.title}</option>)}
          </select>
          {l.property && <div className="small">Rent {inr(l.property.expectedRent)} · Deposit {inr(l.property.securityDeposit)}</div>}
          <div className="row">
            <button className="btn sm" disabled={!l.property} onClick={() => run(() => api(`/leads/${id}/proposal`, { method: 'POST', body: {} }).then((r) => { setWa(r.whatsapp); return r; }), (r) => (r.email.sent ? 'Proposal emailed' : 'Proposal generated; email not sent: ' + r.email.reason))}>Send proposal</button>
            <button className="btn sm ghost" disabled={!l.property} onClick={() => openPdf(`/leads/${id}/proposal.pdf`).catch((e) => setMsg({ ok: false, text: e.message }))}>View PDF</button>
            {wa && <a className="btn sm green" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>}
          </div>
          <div className="small muted">Source: {label(l.source)}{l.sourceDetail ? ` (${l.sourceDetail})` : ''} · Proposal sent: {l.proposalSentAt ? fmtDateTime(l.proposalSentAt) : 'no'}</div>
          <div className="small muted">Assigned: {l.assignedTo?.name || '-'}{l.partner ? ` · Partner: ${l.partner.name}` : ''}</div>
        </div>

        <div className="card grid" style={{ gap: 10 }}>
          <h3>Renter profile</h3>
          <div className="form-grid">
            <label className="f">Current employer<input value={rp.employer || ''} onChange={setRp('employer')} /></label>
            <label className="f">Designation<input value={rp.designation || ''} onChange={setRp('designation')} /></label>
            <label className="f">Monthly income (₹)<input type="number" value={rp.monthlyIncome || ''} onChange={setRp('monthlyIncome')} /></label>
            <label className="f">Family size<input type="number" value={rp.familySize || ''} onChange={setRp('familySize')} /></label>
            <label className="f">Profile<select value={rp.flag || 'neutral'} onChange={setRp('flag')}><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option></select></label>
          </div>
          <label className="f">Work background<textarea value={rp.workBackground || ''} onChange={setRp('workBackground')} /></label>
          <label className="f">Reason for flag<textarea value={rp.flagNotes || ''} onChange={setRp('flagNotes')} /></label>
          <button className="btn sm" onClick={() => update({ renterProfile: rp })}>Save profile</button>
        </div>
      </div>

      <DocumentsPanel lead={id} title="Renter KYC documents" />

      <div className="grid two" style={{ alignItems: 'start' }}>
        <div className="card grid" style={{ gap: 10 }}>
          <h3>Log call or note</h3>
          <div className="row">
            <select value={note.type} onChange={(e) => setNote({ ...note, type: e.target.value })} style={{ width: 120 }}><option value="call">Call</option><option value="note">Note</option><option value="whatsapp">WhatsApp</option></select>
            <label className="small muted">Next follow-up <input type="datetime-local" value={note.followUpAt} onChange={(e) => setNote({ ...note, followUpAt: e.target.value })} style={{ width: 'auto' }} /></label>
          </div>
          <textarea placeholder="What happened?" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} />
          <button className="btn sm" disabled={!note.text} onClick={() => run(() => api(`/leads/${id}/activity`, { method: 'POST', body: { ...note, followUpAt: note.followUpAt ? new Date(note.followUpAt).toISOString() : undefined } }), 'Logged').then(() => setNote({ type: 'call', text: '', followUpAt: '' }))}>Add</button>
          <div className="section-title">Timeline</div>
          <table><tbody>{[...l.activity].reverse().map((a) => <tr key={a._id}><td className="small muted" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(a.at)}</td><td><span className="badge">{a.type}</span> {a.text}<div className="small muted">{a.by?.name}</div></td></tr>)}</tbody></table>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <h3>Visits</h3>
            {l.visits.length === 0 && <p className="muted small">No visits yet.</p>}
            <table><tbody>{l.visits.map((v) => <tr key={v._id}><td className="small">{v.visitedAt ? 'Visited ' + fmtDateTime(v.visitedAt) : 'Scheduled ' + fmtDateTime(v.scheduledAt)}</td><td className="small">{v.property?.title}</td><td className="small muted">{v.feedback}</td></tr>)}</tbody></table>
          </div>
          <div className="card grid" style={{ gap: 10 }}>
            <h3>Rent agreement</h3>
            {agreements.filter((a) => a.status !== 'cancelled').map((a) => (
              <div key={a._id} className="row"><Link to={`/app/agreements/${a._id}`}><b>{a.number}</b></Link><span className="badge">{label(a.status)}</span></div>
            ))}
            {!agreements.some((a) => a.status !== 'cancelled') && (
              <button className="btn sm" style={{ justifySelf: 'start' }} disabled={!l.property} onClick={() => run(() => api('/agreements', { method: 'POST', body: { leadId: id } })).then((a) => a && nav('/app/agreements/' + a._id))}>Create agreement</button>
            )}
            <p className="small muted">Owner, tenant, rent, deposit and inventory are filled in from this lead and its property.</p>
          </div>
          <div className="card grid" style={{ gap: 10 }}>
            <h3>Close deal</h3>
            {isClosed ? (
              <p className="ok">Closed on {fmtDateTime(l.closedAt)} by {l.closedBy?.name} ({l.closedByType}). Deposit {inr(l.depositAmount)}, brokerage {inr(l.companyRevenue)}.</p>
            ) : (
              <>
                <p className="small muted">A deal closes when the agreement is signed and the security deposit is paid. The agreement box is ticked automatically once the agreement is marked as signed.</p>
                <label className="row small"><input type="checkbox" style={{ width: 'auto' }} checked={close.agreementSigned ?? !!l.agreementSigned} onChange={(e) => setClose({ ...close, agreementSigned: e.target.checked })} /> Agreement signed</label>
                <label className="row small"><input type="checkbox" style={{ width: 'auto' }} checked={close.depositPaid} onChange={(e) => setClose({ ...close, depositPaid: e.target.checked })} /> Security deposit received</label>
                <div className="form-grid">
                  <label className="f">Deposit (₹)<input type="number" value={close.depositAmount} onChange={(e) => setClose({ ...close, depositAmount: e.target.value })} /></label>
                  <label className="f">Monthly rent / deal value (₹)<input type="number" value={close.dealValue} onChange={(e) => setClose({ ...close, dealValue: e.target.value })} /></label>
                  <label className="f">Brokerage earned (₹)<input type="number" value={close.companyRevenue} onChange={(e) => setClose({ ...close, companyRevenue: e.target.value })} /></label>
                </div>
                <button className="btn green" disabled={!(close.agreementSigned ?? l.agreementSigned) || !close.depositPaid || !l.property} onClick={() => run(() => api(`/leads/${id}/close`, { method: 'POST', body: { ...close, agreementSigned: close.agreementSigned ?? l.agreementSigned, depositAmount: +close.depositAmount || 0, dealValue: +close.dealValue || 0, companyRevenue: +close.companyRevenue || 0 } }), 'Deal closed and property marked occupied')}>Mark as closed</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
