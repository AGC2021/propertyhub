import { createContext, useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, label, fmtDateTime, mediaUrl } from '../../api';
import { useAuth, isStaff, isManager } from '../../auth';
import DocumentsPanel from '../../components/DocumentsPanel';
import { ACCESSORIES, BHK, FURNISHING, KEY_HOLDERS, PROPERTY_TYPES, PURPOSES, STATES, STATUSES } from '../../constants';

const EMPTY = {
  country: 'India', state: '', city: '', pincode: '', sector: '', society: '', towerBlock: '', floor: '', totalFloors: '', unitNumber: '', propertyAddress: '',
  propertyType: 'flat', bhk: '2BHK', furnishing: 'unfurnished', bathrooms: '', toilets: '', balconies: '', parking: '', carpetArea: '', superArea: '', areaUnit: 'sqft',
  accessories: [], owner: { name: '', phone: '', email: '', permanentAddress: '' },
  purpose: 'lease', expectedRent: '', maintenance: '', securityDeposit: '', leasePeriodMonths: 11, lockInMonths: '', purchasePrice: '', expectedSaleRate: '', negotiable: true,
  registered: false, possessionDate: '', status: 'available_immediately', availableFrom: '',
  keys: { holder: 'owner', contactName: '', contactPhone: '', availability: '', advanceNoticeHours: 24 },
  title: '', description: '', remarks: '', servicePlan: 'none', published: false, approved: false, verified: false,
};
const toDate = (d) => (d ? String(d).slice(0, 10) : '');

const Ctx = createContext(null);
const getv = (p, k) => { const [a, b] = k.split('.'); return b ? p[a]?.[b] : p[k]; };
function F({ k, label: l, type = 'text', ...rest }) {
  const { p, set } = useContext(Ctx);
  return <label className="f">{l}<input type={type} value={getv(p, k) ?? ''} onChange={set(k)} {...rest} /></label>;
}
function S({ k, label: l, options }) {
  const { p, set } = useContext(Ctx);
  return <label className="f">{l}<select value={getv(p, k) ?? ''} onChange={set(k)}>{options.map((o) => <option key={o} value={o}>{label(o)}</option>)}</select></label>;
}
function C({ k, label: l }) {
  const { p, set } = useContext(Ctx);
  return <label className="row small"><input type="checkbox" style={{ width: 'auto' }} checked={!!p[k]} onChange={set(k)} /> {l}</label>;
}

export default function PropertyForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState(EMPTY);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!id) { setP(EMPTY); setSaved(null); return; }
    api('/properties/' + id).then((d) => {
      setSaved(d);
      setP({ ...EMPTY, ...d, owner: { ...EMPTY.owner, ...d.owner }, keys: { ...EMPTY.keys, ...d.keys }, possessionDate: toDate(d.possessionDate), availableFrom: toDate(d.availableFrom) });
    }).catch((e) => setError(e.message));
  }, [id]);

  const set = (path) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    const [a, b] = path.split('.');
    setP((s) => (b ? { ...s, [a]: { ...s[a], [b]: v } } : { ...s, [a]: v }));
  };
  const acc = (name) => p.accessories.find((a) => a.name === name);
  const toggleAcc = (name) => setP((s) => ({ ...s, accessories: acc(name) ? s.accessories.filter((a) => a.name !== name) : [...s.accessories, { name, quantity: 1, remarks: '' }] }));
  const editAcc = (name, k, v) => setP((s) => ({ ...s, accessories: s.accessories.map((a) => (a.name === name ? { ...a, [k]: v } : a)) }));
  const [customAcc, setCustomAcc] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    const body = { ...p };
    ['totalFloors', 'bathrooms', 'toilets', 'balconies', 'carpetArea', 'superArea', 'expectedRent', 'maintenance', 'securityDeposit', 'leasePeriodMonths', 'lockInMonths', 'purchasePrice', 'expectedSaleRate'].forEach((k) => (body[k] = body[k] === '' ? undefined : Number(body[k])));
    body.keys = { ...body.keys, advanceNoticeHours: Number(body.keys.advanceNoticeHours) || 0 };
    if (!body.possessionDate) body.possessionDate = undefined;
    if (!body.availableFrom) body.availableFrom = undefined;
    try {
      const d = id ? await api('/properties/' + id, { method: 'PUT', body }) : await api('/properties', { method: 'POST', body });
      setMsg('Saved. ' + (d.infoStatus === 'complete' ? 'All key info is complete.' : 'Still missing: ' + d.missingFields.join(', ')));
      setSaved(d);
      if (!id) nav('/app/properties/' + d._id, { replace: true });
    } catch (err) { setError(err.message); }
  };

  const upload = async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    setUploading(true);
    try {
      const d = await api(`/properties/${id}/media`, { method: 'POST', form });
      setSaved(d);
    } catch (err) { setError(err.message); } finally { setUploading(false); e.target.value = ''; }
  };
  const removeMedia = async (mid) => setSaved(await api(`/properties/${id}/media/${mid}`, { method: 'DELETE' }));

  const furnished = p.furnishing !== 'unfurnished';
  const shareBase = saved ? `${window.location.origin}/p/${saved.code}` : '';

  return (
    <Ctx.Provider value={{ p, set }}>
    <form onSubmit={save} className="grid" style={{ gap: 16 }}>
      <div className="row">
        <h2 style={{ margin: 0 }}>{id ? saved?.title || 'Edit property' : 'Add property'}</h2>
        {saved && <span className={'badge ' + (saved.infoStatus === 'complete' ? 'green' : 'orange')}>{saved.infoStatus === 'complete' ? 'Complete info' : 'Pending info'}</span>}
        <div className="spacer" />
        <button className="btn">Save</button>
      </div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}
      {saved?.missingFields?.length > 0 && <div className="small muted">Missing: {saved.missingFields.join(', ')}</div>}

      <div className="card">
        <h3>Location</h3>
        <div className="form-grid">
          <F k="country" label="Country" />
          <label className="f">State<input list="states" value={p.state} onChange={set('state')} /><datalist id="states">{STATES.map((s) => <option key={s} value={s} />)}</datalist></label>
          <F k="city" label="City" />
          <F k="pincode" label="Pincode" inputMode="numeric" />
          <F k="sector" label="Sector / area" />
          <F k="society" label="Society / project" />
          <F k="towerBlock" label="Tower / block" />
          <F k="floor" label="Floor" />
          <F k="totalFloors" label="Total floors" type="number" />
          <F k="unitNumber" label="Flat / unit no." />
        </div>
        <label className="f" style={{ marginTop: 12 }}>Full property address<textarea value={p.propertyAddress} onChange={set('propertyAddress')} /></label>
      </div>

      <div className="card">
        <h3>Configuration</h3>
        <div className="form-grid">
          <S k="propertyType" label="Property type" options={PROPERTY_TYPES} />
          <S k="bhk" label="BHK" options={BHK} />
          <S k="furnishing" label="Furnishing" options={FURNISHING} />
          <F k="bathrooms" label="Bathrooms" type="number" />
          <F k="toilets" label="Toilets" type="number" />
          <F k="balconies" label="Balconies" type="number" />
          <F k="parking" label="Parking" placeholder="e.g. 1 covered" />
          <F k="carpetArea" label="Carpet area" type="number" />
          <F k="superArea" label="Super area" type="number" />
          <S k="areaUnit" label="Area unit" options={['sqft', 'sqyd', 'sqm']} />
        </div>
        {furnished && (
          <>
            <div className="section-title">Accessories ({label(p.furnishing)})</div>
            <div className="row">{ACCESSORIES.concat(p.accessories.map((a) => a.name).filter((n) => !ACCESSORIES.includes(n))).map((n) => (
              <button type="button" key={n} className={'btn sm ' + (acc(n) ? '' : 'ghost')} onClick={() => toggleAcc(n)}>{acc(n) ? '✓ ' : ''}{n}</button>
            ))}
              <input placeholder="Other item" value={customAcc} onChange={(e) => setCustomAcc(e.target.value)} style={{ width: 140 }} />
              <button type="button" className="btn sm ghost" onClick={() => { if (customAcc && !acc(customAcc)) toggleAcc(customAcc); setCustomAcc(''); }}>Add</button>
            </div>
            {p.accessories.length > 0 && (
              <table style={{ marginTop: 10 }}><thead><tr><th>Item</th><th style={{ width: 90 }}>Qty</th><th>Remarks</th></tr></thead><tbody>
                {p.accessories.map((a) => (
                  <tr key={a.name}><td>{a.name}</td>
                    <td><input type="number" min="1" value={a.quantity} onChange={(e) => editAcc(a.name, 'quantity', Number(e.target.value))} /></td>
                    <td><input value={a.remarks || ''} placeholder="e.g. 1.5 ton, working" onChange={(e) => editAcc(a.name, 'remarks', e.target.value)} /></td></tr>
                ))}
              </tbody></table>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h3>Owner details</h3>
        <div className="form-grid">
          <F k="owner.name" label="Owner name" />
          <F k="owner.phone" label="Contact number" />
          <F k="owner.email" label="Email" type="email" />
        </div>
        <label className="f" style={{ marginTop: 12 }}>Permanent address<textarea value={p.owner.permanentAddress} onChange={set('owner.permanentAddress')} /></label>
      </div>

      <div className="card">
        <h3>Purpose and commercials (₹)</h3>
        <div className="form-grid">
          <S k="purpose" label="Purpose" options={PURPOSES} />
          {p.purpose !== 'sell' && <>
            <F k="expectedRent" label="Expected rent / month" type="number" />
            <F k="maintenance" label="Maintenance / month" type="number" />
            <F k="securityDeposit" label="Security deposit" type="number" />
            <F k="leasePeriodMonths" label="Lease period (months)" type="number" />
            <F k="lockInMonths" label="Lock-in (months)" type="number" />
          </>}
          {p.purpose !== 'lease' && <F k="expectedSaleRate" label="Expected sale rate" type="number" />}
          <F k="purchasePrice" label="Bought at (internal)" type="number" />
        </div>
        <div className="row" style={{ marginTop: 10 }}><C k="negotiable" label="Negotiable" /><C k="registered" label="Property registered" /></div>
        <div className="form-grid" style={{ marginTop: 10 }}><F k="possessionDate" label="Possession date" type="date" /></div>
      </div>

      <div className="card">
        <h3>Availability and keys</h3>
        <div className="form-grid">
          {isStaff(user) && <S k="status" label="Status" options={STATUSES} />}
          {p.status === 'available_from' && <F k="availableFrom" label="Available from" type="date" />}
          <S k="keys.holder" label="Key is with" options={KEY_HOLDERS} />
          {p.keys.holder === 'third_party' && <>
            <F k="keys.contactName" label="Key holder name" />
            <F k="keys.contactPhone" label="Key holder phone" />
          </>}
          <F k="keys.availability" label="Visit hours" placeholder="e.g. Mon-Sat 10am-6pm" />
          <F k="keys.advanceNoticeHours" label="Advance notice for visits (hours)" type="number" />
        </div>
      </div>

      <div className="card">
        <h3>Listing</h3>
        <div className="form-grid"><F k="title" label="Title (auto if empty)" /></div>
        <label className="f" style={{ marginTop: 10 }}>Description<textarea value={p.description} onChange={set('description')} /></label>
        <label className="f" style={{ marginTop: 10 }}>Internal remarks<textarea value={p.remarks} onChange={set('remarks')} /></label>
        <div className="row" style={{ marginTop: 10 }}>
          {isStaff(user) && <C k="published" label="Show on public website" />}
          {isManager(user) && <C k="approved" label="Approved" />}
          {isManager(user) && <C k="verified" label="Verified (photos, documents and keys checked)" />}
        </div>
        {isStaff(user) && (
          <div className="form-grid" style={{ marginTop: 10 }}>
            <S k="servicePlan" label="Owner's service plan" options={['none', 'one_time', 'key_visit', 'pms']} />
            {saved && <label className="f">Owner proposal<Link className="btn sm secondary" to={`/app/owner-proposal?propertyId=${saved._id}`}>{saved.ownerProposalSentAt ? 'Sent ' + toDate(saved.ownerProposalSentAt) + ', send again' : 'Send to owner'}</Link></label>}
          </div>
        )}
      </div>

      {saved && (
        <div className="card">
          <h3>Photos and videos</h3>
          <input type="file" multiple accept="image/*,video/*" onChange={upload} disabled={uploading} />
          {uploading && <p className="muted">Uploading...</p>}
          <div className="thumbs" style={{ marginTop: 10, flexWrap: 'wrap' }}>
            {saved.media.map((m) => (
              <div key={m._id} style={{ position: 'relative' }}>
                {m.kind === 'video' ? <video src={mediaUrl(m.url)} /> : <img src={mediaUrl(m.url)} alt="" />}
                <button type="button" className="btn sm danger" style={{ position: 'absolute', top: 2, right: 2, padding: '0 6px' }} onClick={() => removeMedia(m._id)}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {!saved && <p className="muted small">Save first, then add photos, videos and owner documents.</p>}
      {saved && <DocumentsPanel property={saved._id} title="Owner documents (ID and ownership proof)" />}

      {saved?.published && (
        <div className="card">
          <h3>Share links (lead source is tracked)</h3>
          {['whatsapp', 'facebook', 'portal', 'referral'].map((s) => (
            <div className="row small" key={s} style={{ marginBottom: 6 }}>
              <span style={{ width: 80 }}>{label(s)}</span>
              <input readOnly value={`${shareBase}?src=${s}`} onFocus={(e) => e.target.select()} style={{ flex: 1 }} />
            </div>
          ))}
        </div>
      )}

      {saved?.statusHistory?.length > 0 && (
        <div className="card">
          <h3>Status history</h3>
          <table><tbody>{[...saved.statusHistory].reverse().map((h) => (
            <tr key={h._id}><td>{fmtDateTime(h.at)}</td><td>{label(h.status)}{h.availableFrom ? ' (' + toDate(h.availableFrom) + ')' : ''}</td><td className="muted">{h.note}</td><td className="muted">{h.by?.name}</td></tr>
          ))}</tbody></table>
        </div>
      )}
      <div><button className="btn">Save</button></div>
    </form>
    </Ctx.Provider>
  );
}
