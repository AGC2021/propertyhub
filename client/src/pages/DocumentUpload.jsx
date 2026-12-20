import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';

const STATE = { verified: ['green', 'Verified'], pending: ['blue', 'Received, being checked'], rejected: ['red', 'Please upload again'], missing: ['gray', 'Needed'] };

// Private page where a renter or owner uploads documents from their phone (no login needed)
export default function DocumentUpload() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [f, setF] = useState({ docType: '', docNumber: '', file: null });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api('/documents/upload/' + token).then(setD).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); }, [token]);
  if (!d) return <div className="container section">{msg ? <p className="error">{msg.text}</p> : 'Loading...'}</div>;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const form = new FormData();
    form.append('docType', f.docType);
    form.append('docNumber', f.docNumber);
    form.append('file', f.file);
    try {
      await api('/documents/upload/' + token, { method: 'POST', form });
      setMsg({ ok: true, text: 'Uploaded. Thank you! Add the next document below.' });
      setF({ docType: '', docNumber: '', file: null });
      e.target.reset();
      await load();
    } catch (err) { setMsg({ ok: false, text: err.message }); } finally { setBusy(false); }
  };

  return (
    <div className="container section" style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 26 }}>Upload your documents</h1>
      <p className="muted">Hello {d.name}. {d.party === 'owner' ? `Please share ownership documents for ${d.propertyTitle || 'your property'}.` : `Please share your KYC documents${d.propertyTitle ? ' for ' + d.propertyTitle : ''}.`} They are used only for verification, the rent agreement and police verification by {d.companyName}.</p>

      <div className="card grid" style={{ gap: 8, marginBottom: 16 }}>
        <h3 style={{ margin: 0 }}>Checklist</h3>
        {d.summary.groups.map((g) => (
          <div key={g.group} className="row"><span style={{ flex: 1 }}>{g.label}</span><span className={'badge ' + STATE[g.state][0]}>{STATE[g.state][1]}</span></div>
        ))}
      </div>

      <form className="card grid" style={{ gap: 10, marginBottom: 16 }} onSubmit={submit}>
        <h3 style={{ margin: 0 }}>Add a document</h3>
        <select required value={f.docType} onChange={(e) => setF({ ...f, docType: e.target.value })}>
          <option value="">Which document is this?</option>
          {Object.entries(d.types).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <input placeholder="Document number (optional, we keep only the last 4 digits)" value={f.docNumber} onChange={(e) => setF({ ...f, docNumber: e.target.value })} />
        <input required type="file" accept="image/*,application/pdf" onChange={(e) => setF({ ...f, file: e.target.files[0] })} />
        <p className="small muted" style={{ margin: 0 }}>Take a clear photo or choose a PDF (max 10 MB). For Aadhaar, you can upload a masked Aadhaar.</p>
        <button className="btn" disabled={busy}>{busy ? 'Uploading...' : 'Upload'}</button>
        {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
      </form>

      {d.documents.length > 0 && (
        <div className="card">
          <h3>Uploaded</h3>
          <table><tbody>{d.documents.map((x) => (
            <tr key={x._id}><td>{x.label}{x.docNumberLast4 && <span className="muted small"> · ending {x.docNumberLast4}</span>}{x.status === 'rejected' && <div className="small" style={{ color: 'var(--red)' }}>{x.rejectReason}</div>}</td>
              <td><span className={'badge ' + (x.status === 'verified' ? 'green' : x.status === 'rejected' ? 'red' : 'blue')}>{x.status === 'pending' ? 'being checked' : x.status}</span></td></tr>
          ))}</tbody></table>
        </div>
      )}
      <p className="small muted">🔒 Your files are stored privately and are visible only to our verification team.</p>
    </div>
  );
}
