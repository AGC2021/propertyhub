import { useEffect, useState } from 'react';
import { api } from '../../api';

const PH = ['startDate', 'endDate', 'termMonths', 'possessionDate', 'monthlyRent', 'monthlyRentWords', 'rentDueDayOrdinal', 'paymentModes', 'proRataBasis', 'rentRevisionText', 'securityDeposit', 'securityDepositWords', 'depositMode', 'depositDate', 'depositRefundDays', 'lockInText', 'noticeDays', 'cureDays', 'maintenanceText', 'minorRepairLimit', 'furnishingLabel', 'pets', 'smoking', 'accessFrom', 'accessTo', 'landlordContact', 'tenantContact', 'state', 'stampDuty', 'registrationFee', 'companyName'];

// Admin editor for the agreement clauses. Parties, property table, special conditions, signatures and annexures are added automatically.
export default function AgreementTemplate() {
  const [t, setT] = useState(null);
  const [isDefault, setIsDefault] = useState(true);
  const [msg, setMsg] = useState(null);
  const load = () => api('/settings/agreement-template').then((d) => { setT(d.template); setIsDefault(d.isDefault); });
  useEffect(() => { load(); }, []);
  if (!t) return <p>Loading...</p>;

  const setSec = (i, k, v) => setT({ ...t, sections: t.sections.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });
  const setClause = (i, c, k, v) => setSec(i, 'clauses', t.sections[i].clauses.map((x, j) => (j === c ? { ...x, [k]: v } : x)));
  const save = async () => {
    try { await api('/settings', { method: 'PUT', body: { agreementTemplate: t } }); setIsDefault(false); setMsg({ ok: true, text: 'Saved. New agreement drafts and downloads use this text.' }); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
  };
  const reset = async () => {
    if (!confirm('Reset all clauses to the standard template?')) return;
    await api('/settings', { method: 'PUT', body: { agreementTemplate: null } });
    await load();
    setMsg({ ok: true, text: 'Reset to the standard template.' });
  };

  return (
    <div className="grid" style={{ gap: 16, maxWidth: 960 }}>
      <div className="row"><h2 style={{ margin: 0 }}>Agreement template</h2>{isDefault && <span className="badge">Standard</span>}<div className="spacer" /><button className="btn ghost" onClick={reset}>Reset to standard</button><button className="btn" onClick={save}>Save</button></div>
      {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
      <p className="small muted">Sections 1 (parties) and 2 (property and occupants), special conditions, signatures and Annexures A to G are generated automatically. Edit the clauses below. Values in double braces are filled in from each agreement: {PH.map((p) => `{{${p}}}`).join(' ')}</p>
      <div className="card form-grid">
        <label className="f">Title<input value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} /></label>
        <label className="f">Subtitle<input value={t.subtitle} onChange={(e) => setT({ ...t, subtitle: e.target.value })} /></label>
      </div>
      {t.sections.map((s, i) => (
        <div className="card grid" key={i} style={{ gap: 8 }}>
          <div className="row">
            <b>{i + 3}.</b><input value={s.heading} onChange={(e) => setSec(i, 'heading', e.target.value)} style={{ flex: 1, fontWeight: 600 }} />
            <button className="btn sm ghost" disabled={i === 0} onClick={() => { const x = [...t.sections]; [x[i - 1], x[i]] = [x[i], x[i - 1]]; setT({ ...t, sections: x }); }}>↑</button>
            <button className="btn sm ghost" onClick={() => confirm('Remove this section?') && setT({ ...t, sections: t.sections.filter((_, j) => j !== i) })}>Remove</button>
          </div>
          {s.clauses.map((c, j) => (
            <div key={j} className="grid" style={{ gap: 4, paddingLeft: 16 }}>
              <div className="row"><span className="small muted">{i + 3}.{j + 1}</span><input value={c.title} onChange={(e) => setClause(i, j, 'title', e.target.value)} style={{ flex: 1 }} />
                <button className="btn sm ghost" onClick={() => setSec(i, 'clauses', s.clauses.filter((_, k) => k !== j))}>×</button></div>
              <textarea value={c.text} onChange={(e) => setClause(i, j, 'text', e.target.value)} style={{ minHeight: 80 }} />
            </div>
          ))}
          <button className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => setSec(i, 'clauses', [...s.clauses, { title: 'New clause', text: '' }])}>+ Add clause</button>
        </div>
      ))}
      <button className="btn ghost" style={{ justifySelf: 'start' }} onClick={() => setT({ ...t, sections: [...t.sections, { heading: 'New section', clauses: [{ title: '', text: '' }] }] })}>+ Add section</button>
      <div><button className="btn" onClick={save}>Save</button></div>
    </div>
  );
}
