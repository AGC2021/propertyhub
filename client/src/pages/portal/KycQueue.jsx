import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDateTime, openPdf } from '../../api';

export default function KycQueue() {
  const [items, setItems] = useState([]);
  const [types, setTypes] = useState({});
  const [status, setStatus] = useState('pending');
  const [msg, setMsg] = useState(null);
  const load = () => api('/documents/queue?status=' + status).then(setItems).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); }, [status]);
  useEffect(() => { api('/documents/types').then((t) => setTypes(t.types)); }, []);
  const act = async (id, body) => { try { await api('/documents/' + id, { method: 'PATCH', body }); load(); } catch (e) { setMsg({ ok: false, text: e.message }); } };

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="row"><h2 style={{ margin: 0 }}>Document verification</h2><div className="spacer" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 160 }}><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="verified">Verified</option></select></div>
      {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
      <div className="table-wrap"><table>
        <thead><tr><th>Document</th><th>Belongs to</th><th>Uploaded</th><th /></tr></thead>
        <tbody>{items.map((x) => (
          <tr key={x._id}>
            <td><b>{types[x.docType]?.label || x.docType}</b>{x.docNumberLast4 && <span className="muted small"> · ending {x.docNumberLast4}</span>}{x.rejectReason && <div className="small" style={{ color: 'var(--red)' }}>{x.rejectReason}</div>}</td>
            <td className="small">{x.party === 'renter' ? <>Renter: <Link to={`/app/leads/${x.lead?._id}`}>{x.lead?.name}</Link></> : <>Owner {x.partyName}: <Link to={`/app/properties/${x.property?._id}`}>{x.property?.title}</Link></>}</td>
            <td className="small">{fmtDateTime(x.createdAt)} · {x.uploadedVia === 'link' ? 'via link' : 'by staff'}</td>
            <td style={{ whiteSpace: 'nowrap' }}>
              <button className="btn sm ghost" onClick={() => openPdf(`/documents/${x._id}/file`)}>View</button>
              {x.status !== 'verified' && <button className="btn sm green" onClick={() => act(x._id, { status: 'verified' })}>Verify</button>}
              {x.status !== 'rejected' && <button className="btn sm ghost" onClick={() => { const r = prompt('Reason for rejection (shown to the person)', 'Photo is blurred, please upload a clear copy'); if (r) act(x._id, { status: 'rejected', rejectReason: r }); }}>Reject</button>}
            </td>
          </tr>
        ))}
        {items.length === 0 && <tr><td colSpan={4} className="muted">Nothing here.</td></tr>}</tbody>
      </table></div>
    </div>
  );
}
