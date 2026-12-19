import { createContext, useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, downloadFile, fmtDateTime, label } from '../../api';
import { KYC_BADGE } from '../../components/DocumentsPanel';

const STATUS_COLOR = { draft: 'gray', in_review: 'orange', agreed: 'blue', signed: 'green', cancelled: 'red' };
const SIDE = { landlord: 'Landlord', tenant: 'Tenant', company: 'Company' };
const Ctx = createContext(null);
const toDate = (d) => (d ? String(d).slice(0, 10) : '');
const getv = (a, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), a);

function F({ k, label: l, type = 'text', ...rest }) {
  const { a, set } = useContext(Ctx);
  let val = getv(a, k);
  if (type === 'date') val = toDate(val);
  return <label className="f">{l}<input type={type} value={val ?? ''} onChange={(e) => set(k, type === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value)} {...rest} /></label>;
}
function S({ k, label: l, options }) {
  const { a, set } = useContext(Ctx);
  return <label className="f">{l}<select value={getv(a, k) ?? ''} onChange={(e) => set(k, e.target.value)}>{options.map((o) => <option key={o} value={o}>{label(o)}</option>)}</select></label>;
}
function Party({ k, title }) {
  return (
    <div className="form-grid">
      <F k={`${k}.title`} label={`${title}: title`} />
      <F k={`${k}.name`} label="Full name" />
      <F k={`${k}.relation`} label="Son/daughter/spouse of" placeholder="e.g. son of Shri R. P. Singh" />
      <F k={`${k}.age`} label="Age" type="number" />
      <F k={`${k}.pan`} label="PAN (optional)" />
      <F k={`${k}.mobile`} label="Mobile" />
      <F k={`${k}.email`} label="Email" type="email" />
      <F k={`${k}.permanentAddress`} label="Permanent address" />
      <F k={`${k}.currentAddress`} label="Current address" />
    </div>
  );
}

export default function AgreementEditor() {
  const { id } = useParams();
  const [a, setA] = useState(null);
  const [msg, setMsg] = useState(null);
  const [cond, setCond] = useState({ text: '', addedBy: 'company' });
  const [links, setLinks] = useState(null);
  const [preview, setPreview] = useState('');

  const load = () => api('/agreements/' + id).then(setA).catch((e) => setMsg({ ok: false, text: e.message }));
  useEffect(() => { load(); }, [id]);
  if (!a) return <p>{msg?.text || 'Loading...'}</p>;

  const set = (path, value) => setA((prev) => {
    const next = structuredClone(prev);
    const keys = path.split('.');
    let o = next;
    keys.slice(0, -1).forEach((k) => { o[k] = o[k] ?? {}; o = o[k]; });
    o[keys.at(-1)] = value;
    return next;
  });
  const run = async (fn, ok) => {
    setMsg(null);
    try { const r = await fn(); if (r?._id) setA(r); else await load(); if (ok) setMsg({ ok: true, text: ok }); return r; }
    catch (e) { setMsg({ ok: false, text: e.message }); }
  };
  const save = () => run(() => api('/agreements/' + id, { method: 'PUT', body: { ...a, property: undefined, lead: undefined } }).then(load), 'Saved');
  const locked = a.status === 'signed' || a.status === 'cancelled';
  const pending = a.specialConditions.filter((c) => c.status === 'proposed').length;

  return (
    <Ctx.Provider value={{ a, set }}>
      <div className="grid" style={{ gap: 16 }}>
        <div className="row">
          <h2 style={{ margin: 0 }}>Agreement {a.number}</h2>
          <span className={'badge ' + STATUS_COLOR[a.status]}>{label(a.status)}</span>
          <span className="small muted">v{a.version} · {a.property?.title} · <Link to={`/app/leads/${a.lead?._id}`}>{a.lead?.name}</Link></span>
          <div className="spacer" />
          {!locked && <button className="btn" onClick={save}>Save</button>}
        </div>
        {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}

        <div className="card grid" style={{ gap: 10 }}>
          <div className="row">
            <span>Landlord: {a.landlordAgreedAt ? <span className="badge green">Agreed {fmtDateTime(a.landlordAgreedAt)}</span> : <span className="badge gray">Not yet</span>}</span>
            <span>Tenant: {a.tenantAgreedAt ? <span className="badge green">Agreed {fmtDateTime(a.tenantAgreedAt)}</span> : <span className="badge gray">Not yet</span>}</span>
            {pending > 0 && <span className="badge orange">{pending} condition(s) pending</span>}
            <span>Tenant KYC: <Link to={`/app/leads/${a.lead?._id}`} className={'badge ' + KYC_BADGE[a.lead?.kycStatus || 'not_started'][0]}>{KYC_BADGE[a.lead?.kycStatus || 'not_started'][1]}</Link></span>
            <span>Owner documents: <Link to={`/app/properties/${a.property?._id}`} className={'badge ' + KYC_BADGE[a.property?.ownerDocsStatus || 'not_started'][0]}>{KYC_BADGE[a.property?.ownerDocsStatus || 'not_started'][1]}</Link></span>
          </div>
          <div className="row">
            {!locked && <button className="btn sm" onClick={() => run(async () => { await save(); const r = await api(`/agreements/${id}/send-review`, { method: 'POST' }); setLinks(r); }, 'Review links ready')}>Save and send review links</button>}
            <button className="btn sm secondary" onClick={() => downloadFile(`/agreements/${id}/agreement.docx`, 'agreement.docx').catch((e) => setMsg({ ok: false, text: e.message }))}>Download {['agreed', 'signed'].includes(a.status) ? 'final' : 'draft'} (Word)</button>
            <button className="btn sm ghost" onClick={() => downloadFile(`/agreements/${id}/police-letter.docx`, 'police-letter.docx').catch((e) => setMsg({ ok: false, text: e.message }))}>Police verification letter</button>
            <button className="btn sm ghost" onClick={async () => setPreview(preview ? '' : (await api(`/agreements/${id}/preview`)).html)}>{preview ? 'Hide preview' : 'Preview'}</button>
            {a.status === 'agreed' && <button className="btn sm green" onClick={() => run(async () => {
              try { return await api(`/agreements/${id}/signed`, { method: 'POST', body: {} }); }
              catch (e) { if (/Not verified yet/.test(e.message) && confirm(e.message + '\n\nMark as signed anyway?')) return api(`/agreements/${id}/signed`, { method: 'POST', body: { override: true } }); throw e; }
            }, 'Marked as signed')}>Mark as signed (stamp paper executed)</button>}
            {!locked && <button className="btn sm ghost" onClick={() => confirm('Cancel this agreement?') && run(() => api(`/agreements/${id}/cancel`, { method: 'POST' }), 'Cancelled')}>Cancel</button>}
          </div>
          {links && (
            <table><tbody>{['landlord', 'tenant'].map((s) => (
              <tr key={s}><td><b>{SIDE[s]}</b></td><td className="small"><input readOnly value={links[s].link} onFocus={(e) => e.target.select()} /></td>
                <td className="small">{links[s].email.sent ? 'Emailed' : 'Email: ' + links[s].email.reason}</td>
                <td>{links[s].whatsapp && <a className="btn sm green" href={links[s].whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>}</td></tr>
            ))}</tbody></table>
          )}
          <p className="small muted">Each side gets a private link to read the draft, propose special conditions, accept or reject the other side's conditions, and confirm. Any change after that needs both sides to confirm again.</p>
        </div>

        {preview && <div className="card agreement-preview" dangerouslySetInnerHTML={{ __html: preview }} />}

        <div className="card grid" style={{ gap: 10 }}>
          <h3>Special conditions</h3>
          {a.specialConditions.length === 0 && <p className="muted small">None yet.</p>}
          {a.specialConditions.map((c) => (
            <div key={c._id} className="row" style={{ alignItems: 'flex-start', borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <div>{c.text}</div>
                <div className="small muted">Proposed by {SIDE[c.addedBy]} · Landlord {c.landlordOk ? '✓' : '–'} · Tenant {c.tenantOk ? '✓' : '–'} {c.note && '· ' + c.note}</div>
              </div>
              <span className={'badge ' + (c.status === 'accepted' ? 'green' : c.status === 'rejected' ? 'red' : 'orange')}>{c.status}</span>
              {!locked && c.status === 'proposed' && <>
                <button className="btn sm ghost" title="Record that both sides accepted" onClick={() => run(() => api(`/agreements/${id}/conditions/${c._id}`, { method: 'PATCH', body: { status: 'accepted' } }))}>Both accepted</button>
                <button className="btn sm ghost" onClick={() => run(() => api(`/agreements/${id}/conditions/${c._id}`, { method: 'PATCH', body: { status: 'rejected' } }))}>Reject</button>
              </>}
              {!locked && <button className="btn sm ghost" onClick={() => run(() => api(`/agreements/${id}/conditions/${c._id}`, { method: 'PATCH', body: { status: 'remove' } }))}>×</button>}
            </div>
          ))}
          {!locked && (
            <div className="row">
              <select value={cond.addedBy} onChange={(e) => setCond({ ...cond, addedBy: e.target.value })} style={{ width: 190 }}>
                <option value="company">Added by company</option><option value="landlord">On behalf of landlord</option><option value="tenant">On behalf of tenant</option>
              </select>
              <input placeholder="e.g. Tenant may keep one pet dog" value={cond.text} onChange={(e) => setCond({ ...cond, text: e.target.value })} style={{ flex: 1 }} />
              <button className="btn sm" disabled={!cond.text} onClick={() => run(() => api(`/agreements/${id}/conditions`, { method: 'POST', body: cond }).then((r) => { setCond({ text: '', addedBy: cond.addedBy }); return r; }))}>Add</button>
            </div>
          )}
        </div>

        <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }} className="grid">
          <div className="card grid" style={{ gap: 10 }}>
            <h3>Landlord (owner)</h3>
            <Party k="landlord" title="Landlord" />
            <h3 style={{ marginTop: 10 }}>Tenant (renter)</h3>
            <Party k="tenant" title="Tenant" />
            <label className="f">Permitted occupants (one per line)<textarea value={(a.occupants || []).join('\n')} onChange={(e) => set('occupants', e.target.value.split('\n'))} /></label>
            {['coLandlords', 'coTenants'].map((k) => (
              <div key={k} className="grid" style={{ gap: 8 }}>
                {(a[k] || []).map((_, i) => (
                  <div key={i} className="card" style={{ background: '#f9fafb' }}>
                    <div className="row"><b>{k === 'coLandlords' ? 'Co-landlord' : 'Co-tenant'} {i + 1}</b><div className="spacer" /><button type="button" className="btn sm ghost" onClick={() => set(k, a[k].filter((__, j) => j !== i))}>Remove</button></div>
                    <Party k={`${k}.${i}`} title={k === 'coLandlords' ? 'Co-landlord' : 'Co-tenant'} />
                  </div>
                ))}
                <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => set(k, [...(a[k] || []), { title: 'Mr./Ms.' }])}>+ Add {k === 'coLandlords' ? 'co-landlord' : 'co-tenant'}</button>
              </div>
            ))}
          </div>

          <div className="card grid" style={{ gap: 10 }}>
            <h3>Execution, term and premises</h3>
            <div className="form-grid">
              <F k="place" label="Place of execution" />
              <F k="executionDate" label="Execution date" type="date" />
              <F k="startDate" label="Start date" type="date" />
              <F k="termMonths" label="Term (months)" type="number" />
              <F k="possessionDate" label="Possession date" type="date" />
              <F k="district" label="District" />
              <F k="parkingSlot" label="Parking slot no." />
              <F k="includedAreas" label="Included areas" placeholder="Balcony, store room" />
              <F k="excludedAreas" label="Excluded areas / items" />
            </div>
            <p className="small muted">End date is worked out automatically{a.endDate ? `: ${toDate(a.endDate)}` : ''}.</p>
          </div>

          <div className="card grid" style={{ gap: 10 }}>
            <h3>Rent and deposit (₹)</h3>
            <div className="form-grid">
              <F k="monthlyRent" label="Monthly rent" type="number" />
              <F k="rentDueDay" label="Rent due by day" type="number" min="1" max="28" />
              <label className="f">Payment modes<input value={(a.paymentModes || []).join(', ')} onChange={(e) => set('paymentModes', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} /></label>
              <S k="proRataBasis" label="Part month basis" options={['actual days in that month', '30 days']} />
              <F k="escalationPercent" label="Increase during term (%)" type="number" />
              <F k="escalationFrom" label="Increase from" placeholder="e.g. 01/07/2027" />
              <F k="paymentAccount.name" label="Account holder" />
              <F k="paymentAccount.bank" label="Bank / UPI app" />
              <F k="paymentAccount.accountOrUpi" label="Account no. / UPI ID" />
              <F k="securityDeposit" label="Security deposit" type="number" />
              <F k="depositMode" label="Deposit paid by" />
              <F k="depositDate" label="Deposit date" type="date" />
              <F k="depositRefundDays" label="Refund within (days)" type="number" />
            </div>
          </div>

          <div className="card grid" style={{ gap: 10 }}>
            <h3>Lock-in, notice and upkeep</h3>
            <div className="form-grid">
              <F k="lockInMonths" label="Lock-in (months, 0 = none)" type="number" />
              <F k="noticeDays" label="Notice period (days)" type="number" />
              <F k="cureDays" label="Time to fix a breach (days)" type="number" />
              <S k="maintenancePaidBy" label="Society maintenance paid by" options={['tenant', 'landlord', 'shared']} />
              {a.maintenancePaidBy === 'shared' && <F k="maintenanceShareText" label="How it is shared" />}
              <F k="minorRepairLimit" label="Tenant pays minor repairs up to (₹)" type="number" />
              <F k="pets" label="Pets" />
              <F k="smoking" label="Smoking" />
              <F k="accessFrom" label="Visits allowed from" />
              <F k="accessTo" label="Visits allowed until" />
            </div>
            <label className="f">If someone leaves during lock-in<input value={a.lockInExitTerms || ''} onChange={(e) => set('lockInExitTerms', e.target.value)} /></label>
          </div>

          <div className="card grid" style={{ gap: 10 }}>
            <h3>Inventory (Annexure B)</h3>
            <table><thead><tr><th>Item</th><th>Qty / make</th><th>Condition</th><th>Remarks</th><th /></tr></thead><tbody>
              {(a.inventory || []).map((x, i) => (
                <tr key={i}>{['item', 'quantity', 'condition', 'remarks'].map((f) => <td key={f}><input value={x[f] || ''} onChange={(e) => set(`inventory.${i}.${f}`, e.target.value)} /></td>)}
                  <td><button type="button" className="btn sm ghost" onClick={() => set('inventory', a.inventory.filter((_, j) => j !== i))}>×</button></td></tr>
              ))}
            </tbody></table>
            <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => set('inventory', [...(a.inventory || []), { item: '', quantity: '1', condition: 'Working', remarks: '' }])}>+ Add item</button>
          </div>

          <div className="card grid" style={{ gap: 10 }}>
            <h3>Stamping, registration and police verification</h3>
            <div className="form-grid">
              <F k="stampDuty" label="Stamp duty (₹)" type="number" />
              <S k="stampDutyPaidBy" label="Paid by" options={['Tenant', 'Landlord', 'Shared equally']} />
              <F k="registrationFee" label="Registration fee (₹)" type="number" />
              <S k="registrationFeePaidBy" label="Paid by" options={['Tenant', 'Landlord', 'Shared equally']} />
              <F k="otherCost" label="Drafting / notary (₹)" type="number" />
              <S k="otherCostPaidBy" label="Paid by" options={['Tenant', 'Landlord', 'Shared equally']} />
              <F k="policeStation" label="Police station" />
              <F k="policeRef" label="Verification reference no." />
            </div>
          </div>
        </fieldset>

        <div className="card">
          <h3>History</h3>
          <table><tbody>{[...a.history].reverse().map((h) => <tr key={h._id}><td className="small muted">{fmtDateTime(h.at)}</td><td>{h.text}</td><td className="small muted">{h.by}</td></tr>)}</tbody></table>
        </div>
        {!locked && <div><button className="btn" onClick={save}>Save</button></div>}
      </div>
    </Ctx.Provider>
  );
}
