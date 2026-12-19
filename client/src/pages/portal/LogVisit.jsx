import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';

// Quick form: staff enter just name, number and email after a site visit. Proposal goes out immediately.
export default function LogVisit() {
  const [props, setProps] = useState([]);
  const [f, setF] = useState({ name: '', phone: '', email: '', propertyId: '', feedback: '', interested: true });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/properties').then(setProps).catch((e) => setError(e.message)); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setResult(null); setBusy(true);
    try { setResult(await api('/leads/visit', { method: 'POST', body: f })); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <h2>Log site visit</h2>
      <p className="muted">Enter the visitor's details. The proposal with our terms is generated and emailed immediately, and a WhatsApp message is ready to send.</p>
      <form className="card grid" style={{ gap: 10 }} onSubmit={submit}>
        <select required value={f.propertyId} onChange={set('propertyId')}>
          <option value="">Select visited property</option>
          {props.map((p) => <option key={p._id} value={p._id}>{p.code} · {p.title}</option>)}
        </select>
        <input required placeholder="Visitor name" value={f.name} onChange={set('name')} />
        <input required placeholder="Mobile number" value={f.phone} onChange={set('phone')} />
        <input type="email" placeholder="Email" value={f.email} onChange={set('email')} />
        <textarea placeholder="Visit feedback (optional)" value={f.feedback} onChange={set('feedback')} />
        <label className="row small"><input type="checkbox" style={{ width: 'auto' }} checked={f.interested} onChange={set('interested')} /> Visitor is interested</label>
        <button className="btn" disabled={busy}>{busy ? 'Sending...' : 'Save visit and send proposal'}</button>
        {error && <div className="error">{error}</div>}
      </form>
      {result && (
        <div className="card ok" style={{ marginTop: 12 }}>
          <p><b>Visit saved.</b> Proposal {result.email.sent ? 'emailed to ' + result.lead.email : 'generated (email not sent: ' + result.email.reason + ')'}.</p>
          <div className="row">
            <a className="btn green" href={result.whatsapp} target="_blank" rel="noreferrer">Send on WhatsApp</a>
            <Link className="btn secondary" to={`/app/leads/${result.lead._id}`}>Open lead</Link>
          </div>
        </div>
      )}
    </div>
  );
}
