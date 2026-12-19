import { useEffect, useState } from 'react';
import { api, inr, label } from '../../api';
import { LEAD_STAGES } from '../../constants';

function Breakdown({ title, rows, name }) {
  const max = Math.max(1, ...rows.map((r) => r.closures));
  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.length === 0 && <p className="muted small">No closures in this period.</p>}
      <table><tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <td style={{ width: '40%' }}>{name(r) || '-'}</td>
            <td><div className="bar" style={{ width: `${(r.closures / max) * 100}%` }} /></td>
            <td style={{ whiteSpace: 'nowrap' }}><b>{r.closures}</b> <span className="muted small">{inr(r.revenue)}</span></td>
          </tr>
        ))}
      </tbody></table>
    </div>
  );
}

export default function Dashboard() {
  const today = new Date().toISOString().slice(0, 10);
  const ago = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const [range, setRange] = useState({ from: ago, to: today });
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/dashboard?from=${range.from}&to=${range.to}`).then(setD).catch((e) => setError(e.message));
  }, [range]);

  if (error) return <p className="error">{error}</p>;
  if (!d) return <p>Loading...</p>;
  const count = (arr, id) => arr.find((x) => x._id === id)?.count || 0;
  const totalLeads = d.funnel.reduce((s, x) => s + x.count, 0);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="row">
        <h2 style={{ margin: 0 }}>Company dashboard</h2>
        <div className="spacer" />
        <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} style={{ width: 'auto' }} />
        <span className="muted">to</span>
        <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} style={{ width: 'auto' }} />
      </div>
      <div className="grid cards">
        <div className="card stat"><span className="muted">Closures</span><b>{d.totals.closures}</b></div>
        <div className="card stat"><span className="muted">Revenue (brokerage)</span><b>{inr(d.totals.revenue)}</b></div>
        <div className="card stat"><span className="muted">New leads</span><b>{totalLeads}</b></div>
        <div className="card stat"><span className="muted">Properties with pending info</span><b>{count(d.propInfo, 'pending')}</b></div>
      </div>
      <div className="grid two">
        <div className="card">
          <h3>Lead funnel</h3>
          <table><tbody>{LEAD_STAGES.map((s) => <tr key={s}><td>{label(s)}</td><td><b>{count(d.funnel, s)}</b></td></tr>)}</tbody></table>
        </div>
        <div className="card">
          <h3>Properties by status</h3>
          <table><tbody>{d.propStatus.map((s) => <tr key={s._id}><td>{label(s._id)}</td><td><b>{s.count}</b></td></tr>)}</tbody></table>
          <h3 style={{ marginTop: 16 }}>Lead sources</h3>
          <table><tbody>{d.sources.map((s) => <tr key={s._id}><td>{label(s._id)}</td><td><b>{s.count}</b></td></tr>)}</tbody></table>
        </div>
      </div>
      <div className="grid two">
        <Breakdown title="Closures by employee" rows={d.byEmployee} name={(r) => r.name} />
        <Breakdown title="Closures by partner / agent" rows={d.byPartner} name={(r) => r.name} />
        <Breakdown title="Closures by city" rows={d.byCity} name={(r) => r._id} />
        <Breakdown title="Closures by sector" rows={d.bySector} name={(r) => [r._id.sector, r._id.city].filter(Boolean).join(', ')} />
        <Breakdown title="Closures by society" rows={d.bySociety} name={(r) => [r._id.society, r._id.city].filter(Boolean).join(', ')} />
      </div>
    </div>
  );
}
