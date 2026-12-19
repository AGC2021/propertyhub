import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, downloadFile } from '../api';

// Private page for the landlord or tenant to review the draft, add conditions and confirm.
export default function AgreementReview() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState(null);
  const load = () => api('/agreements/review/' + token).then(setD).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); }, [token]);
  if (!d) return <div className="container">{msg ? <p className="error">{msg.text}</p> : 'Loading...'}</div>;

  const me = d.side === 'landlord' ? 'Landlord' : 'Tenant';
  const other = d.side === 'landlord' ? 'tenant' : 'landlord';
  const run = async (fn, ok) => { setMsg(null); try { await fn(); await load(); setMsg({ ok: true, text: ok }); } catch (e) { setMsg({ ok: false, text: e.message }); } };
  const needsMe = d.conditions.filter((c) => c.status === 'proposed' && !c[d.side + 'Ok']);
  const locked = d.status === 'signed';

  return (
    <div className="container" style={{ maxWidth: 900 }}>
      <div className="card grid" style={{ gap: 10, marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Rent agreement {d.number}</h2>
        <p className="muted" style={{ margin: 0 }}>You are reviewing as the <b>{me}</b>{d.side === 'landlord' ? ` (${d.landlordName})` : ` (${d.tenantName})`}. Version {d.version}.</p>
        <div className="row">
          <span>You: {d.youAgreed ? <span className="badge green">Agreed</span> : <span className="badge gray">Not yet</span>}</span>
          <span>{other === 'tenant' ? 'Tenant' : 'Landlord'}: {d.otherAgreed ? <span className="badge green">Agreed</span> : <span className="badge gray">Not yet</span>}</span>
          {d.status === 'agreed' && <span className="badge blue">Final, ready to sign on stamp paper</span>}
          {locked && <span className="badge green">Signed</span>}
        </div>
        {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
        <div className="row">
          {!locked && !d.youAgreed && <button className="btn green" disabled={needsMe.length > 0} onClick={() => run(() => api(`/agreements/review/${token}/agree`, { method: 'POST' }), 'Thank you. Your agreement has been recorded.')}>I agree to this draft</button>}
          <button className="btn ghost" onClick={() => downloadFile(`/agreements/review/${token}/agreement.docx`, 'agreement.docx')}>Download (Word)</button>
        </div>
        {needsMe.length > 0 && <p className="small">Please accept or reject the {needsMe.length} pending condition(s) below before agreeing.</p>}
      </div>

      <div className="card grid" style={{ gap: 10, marginBottom: 16 }}>
        <h3 style={{ margin: 0 }}>Special conditions</h3>
        {d.conditions.length === 0 && <p className="muted small">None yet.</p>}
        {d.conditions.map((c) => (
          <div key={c._id} className="row" style={{ alignItems: 'flex-start', borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
            <div style={{ flex: 1 }}>{c.text}<div className="small muted">Proposed by {c.addedBy === d.side ? 'you' : c.addedBy}</div></div>
            <span className={'badge ' + (c.status === 'accepted' ? 'green' : c.status === 'rejected' ? 'red' : 'orange')}>{c.status === 'proposed' && c[d.side + 'Ok'] ? 'waiting for other side' : c.status}</span>
            {!locked && c.status === 'proposed' && !c[d.side + 'Ok'] && <>
              <button className="btn sm green" onClick={() => run(() => api(`/agreements/review/${token}/conditions/${c._id}`, { method: 'POST', body: { decision: 'accept' } }), 'Accepted')}>Accept</button>
              <button className="btn sm danger" onClick={() => run(() => api(`/agreements/review/${token}/conditions/${c._id}`, { method: 'POST', body: { decision: 'reject' } }), 'Rejected')}>Reject</button>
            </>}
          </div>
        ))}
        {!locked && (
          <div className="grid" style={{ gap: 8 }}>
            <textarea placeholder="Add a specific condition you want in the agreement" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn sm" style={{ justifySelf: 'start' }} disabled={text.trim().length < 5} onClick={() => run(() => api(`/agreements/review/${token}/conditions`, { method: 'POST', body: { text } }).then(() => setText('')), 'Condition sent to the other side for acceptance')}>Propose condition</button>
          </div>
        )}
      </div>

      <div className="card agreement-preview" dangerouslySetInnerHTML={{ __html: d.html }} />
    </div>
  );
}
