import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, label, fmtDate, fmtDateTime } from '../../api';
import { LEAD_SOURCES, LEAD_STAGES } from '../../constants';

const STAGE_COLOR = { new: 'blue', contacted: 'blue', visit_scheduled: 'purple', visited: 'purple', proposal_sent: 'orange', negotiation: 'orange', agreement: 'orange', closed: 'green', lost: 'red' };

export default function Leads() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState({ q: '', stage: '', source: '', flag: '', interest: '' });
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ name: '', phone: '', email: '', requirement: '', source: 'telecaller' });
  const [error, setError] = useState('');
  const load = () => api('/leads?' + new URLSearchParams(Object.entries(q).filter(([, v]) => v))).then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [q]);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api('/leads', { method: 'POST', body: f });
      setShow(false); setF({ name: '', phone: '', email: '', requirement: '', source: 'telecaller' }); load();
    } catch (err) { setError(err.message); }
  };
  const set = (k) => (e) => setQ({ ...q, [k]: e.target.value });
  const setf = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="row"><h2 style={{ margin: 0 }}>Leads</h2><div className="spacer" />
        <Link className="btn secondary" to="/app/visit">Log site visit</Link>
        <button className="btn" onClick={() => setShow(!show)}>+ New lead</button></div>
      {show && (
        <form className="card form-grid" onSubmit={add}>
          <input required placeholder="Name" value={f.name} onChange={setf('name')} />
          <input required placeholder="Phone" value={f.phone} onChange={setf('phone')} />
          <input placeholder="Email" type="email" value={f.email} onChange={setf('email')} />
          <input placeholder="Requirement (e.g. 2BHK Sector 62, 25k)" value={f.requirement} onChange={setf('requirement')} />
          <select value={f.source} onChange={setf('source')}>{LEAD_SOURCES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
          <button className="btn">Save lead</button>
        </form>
      )}
      <div className="row">
        <input placeholder="Search name / phone / email" value={q.q} onChange={set('q')} style={{ width: 230 }} />
        <select value={q.stage} onChange={set('stage')} style={{ width: 170 }}><option value="">All stages</option>{LEAD_STAGES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <select value={q.source} onChange={set('source')} style={{ width: 150 }}><option value="">All sources</option>{LEAD_SOURCES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <select value={q.interest} onChange={set('interest')} style={{ width: 170 }}><option value="">Any interest</option>{['rent', 'buy', 'list_property', 'service', 'general'].map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <select value={q.flag} onChange={set('flag')} style={{ width: 150 }}><option value="">Any profile</option><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option></select>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Property</th><th>Stage</th><th>Source</th><th>Owner</th><th>Follow-up</th><th>Updated</th></tr></thead>
        <tbody>
          {items.map((l) => (
            <tr key={l._id}>
              <td><Link to={`/app/leads/${l._id}`}><b>{l.name}</b></Link><div className="small muted">{l.phone}</div>
                {l.renterProfile?.flag !== 'neutral' && <span className={'badge ' + (l.renterProfile?.flag === 'positive' ? 'green' : 'red')}>{l.renterProfile?.flag}</span>}</td>
              <td className="small">{l.interest && l.interest !== 'rent' && <span className="badge purple">{l.service ? label(l.service) : label(l.interest)}</span>} {l.property ? `${l.property.title}` : <span className="muted">{l.requirement || '-'}</span>}</td>
              <td><span className={'badge ' + STAGE_COLOR[l.stage]}>{label(l.stage)}</span>{l.kycStatus && l.kycStatus !== 'not_started' && <div className="small muted">KYC: {label(l.kycStatus)}</div>}</td>
              <td className="small">{label(l.source)}</td>
              <td className="small">{l.assignedTo?.name || '-'}{l.partner && <div className="muted">{l.partner.name}</div>}</td>
              <td className="small">{l.followUpAt ? fmtDateTime(l.followUpAt) : '-'}</td>
              <td className="small muted">{fmtDate(l.updatedAt)}</td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={7} className="muted">No leads.</td></tr>}
        </tbody>
      </table></div>
    </div>
  );
}
