import { useEffect, useState } from 'react';
import { api, openPdf, mediaUrl } from '../../api';

const RP = '{{renterName}} {{home}} {{propertyTitle}} {{society}} {{city}} {{rent}} {{deposit}} {{companyName}}';
const PLACEHOLDERS = '{{ownerName}} {{unitNumber}} {{society}} {{sector}} {{city}} {{rent}} {{companyName}}';
const lines = (arr) => (arr || []).join('\n');
const unlines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);

export default function Settings() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { api('/settings').then((d) => setS({ ...d, termsText: lines(d.proposalTerms) })); }, []);
  if (!s) return <p>Loading...</p>;
  const op = s.ownerProposal;
  const rp = s.renterProposal;
  const setRp = (k, v) => setS({ ...s, renterProposal: { ...rp, [k]: v } });
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  const setOp = (k, v) => setS({ ...s, ownerProposal: { ...op, [k]: v } });
  const setOpt = (i, k, v) => setOp('options', op.options.map((o, j) => (j === i ? { ...o, [k]: v } : o)));
  const setContact = (i, k, v) => setOp('contacts', op.contacts.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  const toggleFeature = (i, code) => setOp('comparison', op.comparison.map((r, j) => (j === i ? { ...r, includedIn: r.includedIn.includes(code) ? r.includedIn.filter((c) => c !== code) : [...r.includedIn, code] } : r)));

  const save = async (e) => {
    e?.preventDefault();
    setMsg(null);
    try {
      const d = await api('/settings', { method: 'PUT', body: { ...s, proposalTerms: unlines(s.termsText), ownerProposal: { ...op, whyUs: op.whyUs.filter((x) => x.trim()), steps: op.steps.filter((x) => x.trim()), options: op.options.map((o) => ({ ...o, points: o.points.filter((x) => x.trim()) })) }, renterProposal: { ...rp, whyUs: rp.whyUs.filter((x) => x.trim()), steps: rp.steps.filter((x) => x.trim()) } } });
      setS({ ...d, termsText: lines(d.proposalTerms) });
      setMsg({ ok: true, text: 'Saved' });
      return true;
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };
  const uploadLogo = async (e) => {
    const form = new FormData();
    form.append('logo', e.target.files[0]);
    try { const d = await api('/settings/logo', { method: 'POST', form }); setS({ ...s, logoUrl: d.logoUrl }); } catch (err) { setMsg({ ok: false, text: err.message }); }
  };
  const previewRenter = async () => { if (await save()) openPdf('/proposals/renter-sample.pdf').catch((e) => setMsg({ ok: false, text: e.message })); };
  const preview = async () => { if (await save()) openPdf('/proposals/owner.pdf?sample=1').catch((e) => setMsg({ ok: false, text: e.message })); };

  return (
    <form className="grid" style={{ gap: 16, maxWidth: 960 }} onSubmit={save}>
      <div className="row"><h2 style={{ margin: 0 }}>Settings</h2><div className="spacer" /><button type="button" className="btn secondary" onClick={preview}>Save and preview owner proposal</button><button className="btn">Save</button></div>
      {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}

      <div className="card grid" style={{ gap: 12 }}>
        <h3>Company</h3>
        <div className="form-grid">
          <label className="f">Company name<input value={s.companyName || ''} onChange={set('companyName')} /></label>
          <label className="f">Website<input value={s.website || ''} onChange={set('website')} /></label>
          <label className="f">Customer care phone<input value={s.companyPhone || ''} onChange={set('companyPhone')} /></label>
          <label className="f">Email<input value={s.companyEmail || ''} onChange={set('companyEmail')} /></label>
          <label className="f">WhatsApp number<input placeholder="919876543210" value={s.whatsappNumber || ''} onChange={set('whatsappNumber')} /></label>
          <label className="f">Logo (PNG/JPG)<input type="file" accept="image/png,image/jpeg" onChange={uploadLogo} /></label>
        </div>
        {s.logoUrl && <img src={mediaUrl(s.logoUrl)} alt="logo" style={{ height: 50, alignSelf: 'start' }} />}
        <label className="f">Address<textarea value={s.companyAddress || ''} onChange={set('companyAddress')} /></label>
      </div>

      <div className="card grid" style={{ gap: 12 }}>
        <h3>Owner service proposal</h3>
        <p className="small muted">Placeholders filled automatically: {PLACEHOLDERS}</p>
        <label className="f">Email subject<input value={op.subject} onChange={(e) => setOp('subject', e.target.value)} /></label>
        <label className="f">Tagline<input value={op.tagline} onChange={(e) => setOp('tagline', e.target.value)} /></label>
        <label className="f">Greeting<input value={op.greeting} onChange={(e) => setOp('greeting', e.target.value)} /></label>
        <label className="f">Introduction<textarea value={op.intro} onChange={(e) => setOp('intro', e.target.value)} /></label>
        <label className="f">Why choose us (one per line, "Heading: detail")<textarea style={{ minHeight: 100 }} value={lines(op.whyUs)} onChange={(e) => setOp('whyUs', e.target.value.split('\n'))} /></label>
        <label className="f">How it works steps (one per line)<textarea value={lines(op.steps)} onChange={(e) => setOp('steps', e.target.value.split('\n'))} /></label>

        <div className="section-title">Plans</div>
        {op.options.map((o, i) => (
          <div key={i} className="card grid" style={{ gap: 8, background: '#f9fafb' }}>
            <div className="form-grid">
              <label className="f">Full title<input value={o.title} onChange={(e) => setOpt(i, 'title', e.target.value)} /></label>
              <label className="f">Short name<input value={o.shortName || ''} onChange={(e) => setOpt(i, 'shortName', e.target.value)} /></label>
              <label className="f">Service charge<input value={o.charge} onChange={(e) => setOpt(i, 'charge', e.target.value)} /></label>
              <label className="f">Charge note<input value={o.chargeNote || ''} onChange={(e) => setOpt(i, 'chargeNote', e.target.value)} /></label>
              <label className="f">Best for<input value={o.bestFor || ''} onChange={(e) => setOpt(i, 'bestFor', e.target.value)} /></label>
              <label className="row small" style={{ alignSelf: 'end' }}><input type="checkbox" style={{ width: 'auto' }} checked={!!o.recommended} onChange={(e) => setOpt(i, 'recommended', e.target.checked)} /> Mark as most popular</label>
            </div>
            <label className="f">Summary<input value={o.summary || ''} onChange={(e) => setOpt(i, 'summary', e.target.value)} /></label>
            <label className="f">Scope points (one per line)<textarea style={{ minHeight: 110 }} value={lines(o.points)} onChange={(e) => setOpt(i, 'points', e.target.value.split('\n'))} /></label>
            <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => setOp('options', op.options.filter((_, j) => j !== i))}>Remove plan</button>
          </div>
        ))}
        <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => setOp('options', [...op.options, { code: 'plan_' + Date.now().toString(36), title: 'New plan', shortName: 'New plan', charge: '', points: [] }])}>+ Add plan</button>

        <div className="section-title">Comparison table</div>
        <div className="table-wrap"><table>
          <thead><tr><th>Feature</th>{op.options.map((o) => <th key={o.code} style={{ textAlign: 'center' }}>{o.shortName || o.title}</th>)}<th /></tr></thead>
          <tbody>{op.comparison.map((r, i) => (
            <tr key={i}>
              <td><input value={r.feature} onChange={(e) => setOp('comparison', op.comparison.map((x, j) => (j === i ? { ...x, feature: e.target.value } : x)))} /></td>
              {op.options.map((o) => <td key={o.code} style={{ textAlign: 'center' }}><input type="checkbox" style={{ width: 'auto' }} checked={r.includedIn.includes(o.code)} onChange={() => toggleFeature(i, o.code)} /></td>)}
              <td><button type="button" className="btn sm ghost" onClick={() => setOp('comparison', op.comparison.filter((_, j) => j !== i))}>×</button></td>
            </tr>
          ))}</tbody>
        </table></div>
        <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => setOp('comparison', [...op.comparison, { feature: '', includedIn: [] }])}>+ Add feature row</button>

        <div className="section-title">Registration and closing</div>
        <label className="f">How to register<textarea value={op.howToRegister} onChange={(e) => setOp('howToRegister', e.target.value)} /></label>
        <label className="f">Registration link (optional)<input value={op.registerLink || ''} onChange={(e) => setOp('registerLink', e.target.value)} /></label>
        <label className="f">Highlighted note<input value={op.note || ''} onChange={(e) => setOp('note', e.target.value)} /></label>
        <label className="f">Closing line<input value={op.closing || ''} onChange={(e) => setOp('closing', e.target.value)} /></label>

        <div className="section-title">Contact team</div>
        {op.contacts.map((c, i) => (
          <div className="row" key={i}>
            <input placeholder="Department" value={c.department} onChange={(e) => setContact(i, 'department', e.target.value)} style={{ flex: 1 }} />
            <input placeholder="Name" value={c.name} onChange={(e) => setContact(i, 'name', e.target.value)} style={{ flex: 1 }} />
            <input placeholder="Phone" value={c.phone} onChange={(e) => setContact(i, 'phone', e.target.value)} style={{ flex: 1 }} />
            <button type="button" className="btn sm ghost" onClick={() => setOp('contacts', op.contacts.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => setOp('contacts', [...op.contacts, { department: '', name: '', phone: '' }])}>+ Add contact</button>
      </div>

      <div className="card grid" style={{ gap: 12 }}>
        <h3>Renter proposal (sent to prospective renters after a visit or from a lead)</h3>
        <p className="small muted">Sent in the email body, as a WhatsApp message and as a PDF. Property details, rent, deposit and maintenance are added automatically. Placeholders: {RP}</p>
        <label className="f">Email subject<input value={rp.subject} onChange={(e) => setRp('subject', e.target.value)} /></label>
        <label className="f">Tagline<input value={rp.tagline || ''} onChange={(e) => setRp('tagline', e.target.value)} /></label>
        <label className="f">Greeting<input value={rp.greeting} onChange={(e) => setRp('greeting', e.target.value)} /></label>
        <label className="f">Introduction<textarea value={rp.intro} onChange={(e) => setRp('intro', e.target.value)} /></label>
        <label className="f">Our service charge for renters<input value={s.brokerageRule || ''} onChange={set('brokerageRule')} /></label>
        <label className="f">Why rent with us (one per line, "Heading: detail")<textarea style={{ minHeight: 100 }} value={lines(rp.whyUs)} onChange={(e) => setRp('whyUs', e.target.value.split('\n'))} /></label>
        <label className="f">Next steps (one per line)<textarea value={lines(rp.steps)} onChange={(e) => setRp('steps', e.target.value.split('\n'))} /></label>
        <label className="f">Terms and conditions (one per line)<textarea style={{ minHeight: 140 }} value={s.termsText} onChange={set('termsText')} /></label>
        <label className="f">Closing call to action<input value={rp.closing || ''} onChange={(e) => setRp('closing', e.target.value)} /></label>
        <button type="button" className="btn sm secondary" style={{ justifySelf: 'start' }} onClick={previewRenter}>Save and preview renter proposal</button>
      </div>
      <div><button className="btn">Save</button></div>
    </form>
  );
}
