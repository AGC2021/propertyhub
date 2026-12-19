import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate, label } from '../../api';

const STATUS_COLOR = { draft: 'gray', in_review: 'orange', agreed: 'blue', signed: 'green', cancelled: 'red' };

export default function Agreements() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api('/agreements').then(setItems).catch((e) => setError(e.message)); }, []);
  return (
    <div className="grid" style={{ gap: 12 }}>
      <h2 style={{ margin: 0 }}>Rent agreements</h2>
      <p className="muted small">Create an agreement from a lead (open the lead and choose "Create agreement").</p>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap"><table>
        <thead><tr><th>No.</th><th>Property</th><th>Landlord</th><th>Tenant</th><th>Rent</th><th>Start</th><th>Status</th></tr></thead>
        <tbody>{items.map((a) => (
          <tr key={a._id}>
            <td><Link to={`/app/agreements/${a._id}`}><b>{a.number}</b></Link></td>
            <td className="small">{a.property?.title}</td>
            <td className="small">{a.landlord?.name}</td>
            <td className="small">{a.tenant?.name}</td>
            <td>₹{(a.monthlyRent || 0).toLocaleString('en-IN')}</td>
            <td className="small">{fmtDate(a.startDate)}</td>
            <td><span className={'badge ' + STATUS_COLOR[a.status]}>{label(a.status)}</span></td>
          </tr>
        ))}
        {items.length === 0 && <tr><td colSpan={7} className="muted">No agreements yet.</td></tr>}</tbody>
      </table></div>
    </div>
  );
}
