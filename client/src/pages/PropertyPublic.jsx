import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api, inr, label, fmtDate, mediaUrl } from '../api';
import { StatusBadge, priceLine } from '../components/PropertyCard';

function toLocalInput(d) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 16);
}

export default function PropertyPublic() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const src = params.get('src') || '';
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState('visit');
  const [f, setF] = useState({ name: '', phone: '', email: '', message: '', preferredAt: '' });
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api('/properties/public/' + code).then(setP).catch((e) => setError(e.message));
  }, [code]);

  if (error) return <div className="container"><p className="error">{error}</p></div>;
  if (!p) return <div className="container">Loading...</div>;

  const notice = p.keys?.advanceNoticeHours ?? 24;
  const minVisit = toLocalInput(new Date(Date.now() + notice * 3600e3));
  const media = p.media || [];
  const shareUrl = `${window.location.origin}/p/${p.code}`;
  const shareText = `${p.title} - ${priceLine(p)}\n${shareUrl}?src=whatsapp`;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      if (mode === 'visit') {
        await api('/leads/visit-request', { method: 'POST', body: { ...f, preferredAt: new Date(f.preferredAt).toISOString(), propertyCode: p.code, src } });
        setMsg({ ok: true, text: 'Visit requested. Our team will call you to confirm.' });
      } else {
        await api('/leads/enquiry', { method: 'POST', body: { ...f, propertyCode: p.code, src } });
        setMsg({ ok: true, text: 'Thanks! Our team will contact you shortly.' });
      }
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };

  const Media = ({ m, ...rest }) => (m.kind === 'video' ? <video src={mediaUrl(m.url)} controls {...rest} /> : <img src={mediaUrl(m.url)} alt="" {...rest} />);

  return (
    <div className="container">
      {media.length > 0 ? (
        <div className="gallery">
          <Media m={media[active]} />
          <div className="thumbs" style={{ flexDirection: 'column' }}>
            {media.map((m, i) => <Media key={m._id} m={m} onClick={() => setActive(i)} style={{ opacity: i === active ? 1 : 0.6 }} />)}
          </div>
        </div>
      ) : <div className="card muted">Photos coming soon</div>}

      <div className="grid two" style={{ marginTop: 16, alignItems: 'start' }}>
        <div className="card">
          <div className="row"><StatusBadge p={p} />{p.verified && <span className="badge blue">✔ Verified by our team</span>}<span className="small muted">Code {p.code}</span></div>
          <h1 style={{ marginTop: 8 }}>{p.title}</h1>
          <p className="muted">{[p.towerBlock && 'Tower ' + p.towerBlock, p.society, p.sector, p.city, p.state, p.pincode].filter(Boolean).join(', ')}</p>
          <div className="price" style={{ fontSize: 24 }}>{priceLine(p)}</div>
          {p.purpose === 'both' && <p>Also for sale at {inr(p.expectedSaleRate)}</p>}

          <div className="section-title">Details</div>
          <div className="kv">
            <div><span>Type</span>{label(p.propertyType)}</div>
            {p.bhk !== 'NA' && <div><span>Configuration</span>{p.bhk}</div>}
            <div><span>Furnishing</span>{label(p.furnishing)}</div>
            {p.bathrooms != null && <div><span>Bathrooms</span>{p.bathrooms}</div>}
            {p.floor && <div><span>Floor</span>{p.floor}{p.totalFloors ? ` of ${p.totalFloors}` : ''}</div>}
            {p.carpetArea && <div><span>Carpet area</span>{p.carpetArea} {p.areaUnit}</div>}
            {p.purpose !== 'sell' && <div><span>Security deposit</span>{inr(p.securityDeposit)}</div>}
            {p.maintenance > 0 && <div><span>Maintenance</span>{inr(p.maintenance)}/month</div>}
            {p.leasePeriodMonths && <div><span>Lease period</span>{p.leasePeriodMonths} months</div>}
            <div><span>Registered</span>{p.registered ? 'Yes' : 'No'}</div>
            {p.possessionDate && <div><span>Possession</span>{fmtDate(p.possessionDate)}</div>}
          </div>
          {p.accessories?.length > 0 && (
            <>
              <div className="section-title">What's included</div>
              <div className="row">{p.accessories.map((a) => <span className="badge" key={a.name}>{a.name}{a.quantity > 1 ? ` ×${a.quantity}` : ''}{a.remarks ? ` (${a.remarks})` : ''}</span>)}</div>
            </>
          )}
          {p.description && <><div className="section-title">About</div><p style={{ whiteSpace: 'pre-wrap' }}>{p.description}</p></>}
          <div className="section-title">Share</div>
          <div className="row">
            <a className="btn sm green" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}>Share on WhatsApp</a>
            <button className="btn sm ghost" onClick={() => navigator.clipboard?.writeText(shareUrl)}>Copy link</button>
          </div>
        </div>

        <form className="card" onSubmit={submit}>
          <div className="row" style={{ marginBottom: 12 }}>
            <button type="button" className={'btn sm ' + (mode === 'visit' ? '' : 'ghost')} onClick={() => setMode('visit')}>Book a site visit</button>
            <button type="button" className={'btn sm ' + (mode === 'enquiry' ? '' : 'ghost')} onClick={() => setMode('enquiry')}>Ask a question</button>
          </div>
          <div className="grid" style={{ gap: 10 }}>
            <input required placeholder="Your name" value={f.name} onChange={set('name')} />
            <input required placeholder="Mobile number" value={f.phone} onChange={set('phone')} />
            <input type="email" placeholder="Email (to receive the proposal)" value={f.email} onChange={set('email')} />
            {mode === 'visit' ? (
              <label className="f">Preferred visit time (at least {notice} hours ahead{p.keys?.availability ? `, ${p.keys.availability}` : ''})
                <input required type="datetime-local" min={minVisit} value={f.preferredAt} onChange={set('preferredAt')} />
              </label>
            ) : <textarea placeholder="Your message" value={f.message} onChange={set('message')} />}
            <button className="btn">{mode === 'visit' ? 'Request visit' : 'Send enquiry'}</button>
            {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
          </div>
        </form>
      </div>
    </div>
  );
}
