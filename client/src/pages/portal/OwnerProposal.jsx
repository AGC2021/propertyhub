import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, openPdf } from '../../api';

// Send the service proposal to a property owner: pick a listed property, or type a new owner's details.
export default function OwnerProposal() {
  const [params] = useSearchParams();
  const [props, setProps] = useState([]);
  const [mode, setMode] = useState(params.get('propertyId') ? 'property' : 'new');
  const [propertyId, setPropertyId] = useState(params.get('propertyId') || '');
  const [f, setF] = useState({ ownerName: '', phone: '', email: '', unitNumber: '', society: '', city: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/properties').then(setProps).catch(() => {}); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const body = mode === 'property' ? { propertyId } : f;

  const send = async (e) => {
    e.preventDefault();
    setError(''); setResult(null); setBusy(true);
    try { setResult(await api('/proposals/owner', { method: 'POST', body })); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const preview = () => openPdf('/proposals/owner.pdf?' + new URLSearchParams(body)).catch((e) => setError(e.message));

  return (
    <div style={{ maxWidth: 620 }}>
      <h2>Send owner proposal</h2>
      <p className="muted">Sends your service plans to a property owner by email (PDF attached) and prepares a WhatsApp message. Edit the content in Settings.</p>
      <form className="card grid" style={{ gap: 10 }} onSubmit={send}>
        <div className="row">
          <button type="button" className={'btn sm ' + (mode === 'new' ? '' : 'ghost')} onClick={() => setMode('new')}>New owner</button>
          <button type="button" className={'btn sm ' + (mode === 'property' ? '' : 'ghost')} onClick={() => setMode('property')}>Listed property</button>
        </div>
        {mode === 'property' ? (
          <select required value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
            <option value="">Select property</option>
            {props.map((p) => <option key={p._id} value={p._id}>{p.code} · {p.title} · {p.owner?.name || 'no owner name'}</option>)}
          </select>
        ) : (
          <div className="form-grid">
            <input required placeholder="Owner name" value={f.ownerName} onChange={set('ownerName')} />
            <input placeholder="Mobile number" value={f.phone} onChange={set('phone')} />
            <input type="email" placeholder="Email" value={f.email} onChange={set('email')} />
            <input placeholder="Flat / unit no." value={f.unitNumber} onChange={set('unitNumber')} />
            <input placeholder="Society" value={f.society} onChange={set('society')} />
            <input placeholder="City" value={f.city} onChange={set('city')} />
          </div>
        )}
        <div className="row">
          <button className="btn" disabled={busy}>{busy ? 'Sending...' : 'Send proposal'}</button>
          <button type="button" className="btn ghost" onClick={preview}>Preview PDF</button>
        </div>
        {error && <div className="error">{error}</div>}
      </form>
      {result && (
        <div className="card ok" style={{ marginTop: 12 }}>
          <p>{result.email.sent ? 'Proposal emailed to the owner.' : 'Proposal ready. Email not sent: ' + result.email.reason + '.'}</p>
          {result.whatsapp && <a className="btn green" href={result.whatsapp} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
        </div>
      )}
    </div>
  );
}
