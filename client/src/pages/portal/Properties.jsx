import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, inr, label, fmtDate } from '../../api';
import { useAuth, isStaff } from '../../auth';
import { STATUSES } from '../../constants';
import { StatusBadge } from '../../components/PropertyCard';

export default function Properties() {
  const { user } = useAuth();
  const staff = isStaff(user);
  const [items, setItems] = useState([]);
  const [q, setQ] = useState({ city: '', society: '', status: '', infoStatus: '' });
  const [error, setError] = useState('');

  const load = () => api('/properties?' + new URLSearchParams(Object.entries(q).filter(([, v]) => v))).then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [q]);

  const changeStatus = async (p, status) => {
    let availableFrom;
    if (status === 'available_from') {
      availableFrom = prompt('Available from date (YYYY-MM-DD)');
      if (!availableFrom) return;
    }
    try {
      await api(`/properties/${p._id}/status`, { method: 'PATCH', body: { status, availableFrom } });
      load();
    } catch (e) { setError(e.message); }
  };

  const set = (k) => (e) => setQ({ ...q, [k]: e.target.value });
  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="row"><h2 style={{ margin: 0 }}>Properties</h2><div className="spacer" /><Link className="btn" to="/app/properties/new">+ Add property</Link>
        {(staff || user?.role === 'partner') && <Link className="btn ghost" to="/app/properties/import">Import from Excel</Link>}
        <a className="btn ghost" href="/api/properties/feed.csv" target="_blank">Portal feed (CSV)</a></div>
      <div className="row">
        <input placeholder="City" value={q.city} onChange={set('city')} style={{ width: 150 }} />
        <input placeholder="Society" value={q.society} onChange={set('society')} style={{ width: 150 }} />
        <select value={q.status} onChange={set('status')} style={{ width: 190 }}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <select value={q.infoStatus} onChange={set('infoStatus')} style={{ width: 170 }}><option value="">Complete + pending</option><option value="complete">Complete info</option><option value="pending">Pending info</option></select>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap"><table>
        <thead><tr><th>Property</th><th>Location</th><th>Rent / price</th><th>Status</th><th>Info</th><th>Assigned</th><th>Website</th></tr></thead>
        <tbody>
          {items.map((p) => (
            <tr key={p._id}>
              <td><Link to={`/app/properties/${p._id}`}><b>{p.title}</b></Link><div className="small muted">{p.code} · {label(p.source)}</div></td>
              <td className="small">{[p.towerBlock && 'T-' + p.towerBlock, p.floor && 'Fl ' + p.floor, p.society, p.sector, p.city].filter(Boolean).join(', ')}</td>
              <td>{p.purpose === 'sell' ? inr(p.expectedSaleRate) : inr(p.expectedRent)}</td>
              <td>
                <StatusBadge p={p} />
                {staff && (
                  <select value="" onChange={(e) => changeStatus(p, e.target.value)} style={{ marginTop: 4, fontSize: 12, padding: 4 }}>
                    <option value="">Change...</option>{STATUSES.filter((s) => s !== p.status || s === 'available_from').map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                )}
              </td>
              <td>{p.infoStatus === 'complete' ? <span className="badge green">Complete</span> : <span className="badge orange" title={p.missingFields.join(', ')}>Pending ({p.missingFields.length})</span>}</td>
              <td className="small">{p.assignedTo?.name || '-'}{p.partner && <div className="muted">Partner: {p.partner.name}</div>}</td>
              <td className="small">
                {p.published && p.approved ? <a href={`/p/${p.code}`} target="_blank" rel="noreferrer">Live ↗</a> : p.approved ? 'Not published' : <span className="badge orange">Awaiting approval</span>}
                <div className="muted">{fmtDate(p.updatedAt)}</div>
              </td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={7} className="muted">No properties yet.</td></tr>}
        </tbody>
      </table></div>
    </div>
  );
}
