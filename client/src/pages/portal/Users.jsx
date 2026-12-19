import { useEffect, useState } from 'react';
import { api, label } from '../../api';
import { useAuth } from '../../auth';

const CREATABLE = { superadmin: ['manager', 'employee', 'partner', 'superadmin'], manager: ['employee', 'partner'], partner: ['partner'] };

function Tree({ nodes }) {
  if (!nodes?.length) return null;
  return (
    <ul>{nodes.map((n) => (
      <li key={n._id}><b>{n.name}</b> <span className="badge">{n.role}</span> <span className="small muted">{n.designation}</span>{!n.active && <span className="badge red">inactive</span>}
        <Tree nodes={n.children} /></li>
    ))}</ul>
  );
}

export default function Users() {
  const { user } = useAuth();
  const roles = CREATABLE[user.role] || [];
  const [users, setUsers] = useState([]);
  const [tree, setTree] = useState([]);
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: roles[0], designation: '', reportsTo: '', commissionType: 'percent', commissionValue: '' });
  const [msg, setMsg] = useState(null);
  const load = () => { api('/users').then(setUsers); api('/users/tree').then(setTree); };
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    setMsg(null);
    const body = { ...f, reportsTo: f.reportsTo || undefined };
    if (f.role === 'partner') body.partnerInfo = { companyName: f.name, commissionType: f.commissionType, commissionValue: Number(f.commissionValue) || 0 };
    try {
      await api('/users', { method: 'POST', body });
      setMsg({ ok: true, text: `${f.name} added. Share the email and password with them.` });
      setF({ ...f, name: '', email: '', phone: '', password: '', designation: '' });
      load();
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };
  const toggle = async (u) => { await api('/users/' + u._id, { method: 'PATCH', body: { active: !u.active } }); load(); };
  const managers = users.filter((u) => ['superadmin', 'manager', 'employee', 'partner'].includes(u.role));

  return (
    <div className="grid" style={{ gap: 16 }}>
      <h2 style={{ margin: 0 }}>{user.role === 'partner' ? 'My team' : 'Team and partners'}</h2>
      <div className="grid two" style={{ alignItems: 'start' }}>
        <form className="card grid" style={{ gap: 10 }} onSubmit={add}>
          <h3>Add user</h3>
          <div className="form-grid">
            <label className="f">Role<select value={f.role} onChange={set('role')}>{roles.map((r) => <option key={r} value={r}>{label(r)}</option>)}</select></label>
            <label className="f">Name<input required value={f.name} onChange={set('name')} /></label>
            <label className="f">Email<input required type="email" value={f.email} onChange={set('email')} /></label>
            <label className="f">Phone<input value={f.phone} onChange={set('phone')} /></label>
            <label className="f">Designation<input placeholder="e.g. Telecaller" value={f.designation} onChange={set('designation')} /></label>
            <label className="f">Temporary password<input required minLength={6} value={f.password} onChange={set('password')} /></label>
            {f.role !== 'superadmin' && <label className="f">Reports to<select value={f.reportsTo} onChange={set('reportsTo')}><option value="">Me</option>{managers.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.role})</option>)}</select></label>}
            {f.role === 'partner' && <>
              <label className="f">Commission type<select value={f.commissionType} onChange={set('commissionType')}><option value="percent">% of brokerage</option><option value="fixed">Fixed ₹ per closure</option></select></label>
              <label className="f">Commission value<input type="number" value={f.commissionValue} onChange={set('commissionValue')} /></label>
            </>}
          </div>
          <button className="btn">Add</button>
          {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
        </form>
        <div className="card tree"><h3>Hierarchy</h3><Tree nodes={tree} /></div>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Role</th><th>Reports to</th><th>Contact</th><th>Commission</th><th></th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u._id}>
            <td><b>{u.name}</b><div className="small muted">{u.designation}</div></td>
            <td><span className="badge">{u.role}</span></td>
            <td className="small">{u.reportsTo?.name || '-'}</td>
            <td className="small">{u.email}<div className="muted">{u.phone}</div></td>
            <td className="small">{u.role === 'partner' && u.partnerInfo?.commissionValue ? (u.partnerInfo.commissionType === 'percent' ? u.partnerInfo.commissionValue + '%' : '₹' + u.partnerInfo.commissionValue) : '-'}</td>
            <td>{u._id !== user.id && <button className="btn sm ghost" onClick={() => toggle(u)}>{u.active ? 'Deactivate' : 'Activate'}</button>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
