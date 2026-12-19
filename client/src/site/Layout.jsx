import { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api, mediaUrl } from '../api';
import { useAuth } from '../auth';
import { SERVICES } from './services';
import { Icons } from './Illustrations';

const BrandCtx = createContext({ companyName: '' });
export const useBrand = () => useContext(BrandCtx);

export function BrandProvider({ children }) {
  const [brand, setBrand] = useState({ companyName: 'NestEase Realty' });
  useEffect(() => {
    api('/settings/public').then((b) => { setBrand(b); document.title = `${b.companyName} - Homes for rent, sale and property management`; }).catch(() => {});
  }, []);
  return <BrandCtx.Provider value={brand}>{children}</BrandCtx.Provider>;
}

export function Header() {
  const brand = useBrand();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [svc, setSvc] = useState(false);
  useEffect(() => { setOpen(false); setSvc(false); }, [loc.pathname, loc.search]);

  return (
    <header className="topbar">
      <div className="container nav">
        <Link to="/" className="brand"><img src={brand.logoUrl ? mediaUrl(brand.logoUrl) : '/icon.svg'} height="30" alt="" /> {brand.companyName}</Link>
        <button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
        <nav className={'nav-links' + (open ? ' open' : '')}>
          <NavLink to="/properties?purpose=lease">Rent</NavLink>
          <NavLink to="/properties?purpose=sell">Buy</NavLink>
          <div className="dd" onMouseLeave={() => setSvc(false)}>
            <button className="dd-btn" onClick={() => setSvc(!svc)} onMouseEnter={() => setSvc(true)}>Services ▾</button>
            {svc && (
              <div className="dd-menu">
                {SERVICES.map((s) => { const Ic = Icons[s.icon]; return <Link key={s.slug} to={`/services/${s.slug}`}><Ic size={20} color="#1d4ed8" /> {s.title}</Link>; })}
                <Link to="/services" className="dd-all">All services →</Link>
              </div>
            )}
          </div>
          <NavLink to="/owners">For owners</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          <span className="spacer" />
          {user ? (
            <>
              {user.role !== 'renter' && <Link className="btn sm secondary" to="/app">Dashboard</Link>}
              <button className="btn sm ghost" onClick={() => { logout(); nav('/'); }}>Log out</button>
            </>
          ) : (
            <>
              <Link className="btn sm secondary" to="/owners#plans">List property</Link>
              <Link className="btn sm" to="/login">Log in</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  const b = useBrand();
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="brand" style={{ color: '#fff' }}><img src={b.logoUrl ? mediaUrl(b.logoUrl) : '/icon.svg'} height="28" alt="" /> {b.companyName}</div>
          <p className="muted-l">{b.tagline || 'Verified homes, verified tenants, and care for your property.'}</p>
          <div className="grid" style={{ gap: 6 }}>
            {b.companyPhone && <a href={`tel:${b.companyPhone.replace(/\s/g, '')}`}><Icons.phone size={16} /> {b.companyPhone}</a>}
            {b.companyEmail && <a href={`mailto:${b.companyEmail}`}><Icons.mail size={16} /> {b.companyEmail}</a>}
            {b.companyAddress && <span className="muted-l"><Icons.pin size={16} /> {b.companyAddress}</span>}
          </div>
        </div>
        <div><h4>Renting</h4><Link to="/properties?purpose=lease">Homes for rent</Link><Link to="/services/lease">Lease your property</Link><Link to="/services/key-visit-management">Key and visit management</Link></div>
        <div><h4>Owners</h4><Link to="/owners">Plans and pricing</Link><Link to="/services/property-management">Property management</Link><Link to="/services/buy-sell">Buy and sell</Link></div>
        <div><h4>Home services</h4>{SERVICES.filter((s) => s.group === 'Home services').map((s) => <Link key={s.slug} to={`/services/${s.slug}`}>{s.title}</Link>)}</div>
        <div><h4>Company</h4><Link to="/about">About us</Link><Link to="/contact">Contact</Link><Link to="/login">Staff and partner login</Link></div>
      </div>
      <div className="container footer-bottom">© {new Date().getFullYear()} {b.companyName}. All rights reserved.</div>
      {b.whatsappNumber && <a className="wa-float" href={`https://wa.me/${b.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><Icons.chat size={26} color="#fff" /></a>}
    </footer>
  );
}

// Reusable enquiry form that creates a lead tagged with interest / service
export function EnquiryForm({ interest = 'general', service, title = 'Request a call back', button = 'Submit', compact }) {
  const [f, setF] = useState({ name: '', phone: '', email: '', city: '', message: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const loc = useLocation();
  const src = new URLSearchParams(loc.search).get('src') || undefined;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      await api('/leads/enquiry', { method: 'POST', body: { ...f, interest, service, src } });
      setMsg({ ok: true, text: 'Thank you! Our team will call you shortly.' });
      setF({ name: '', phone: '', email: '', city: '', message: '' });
    } catch (err) { setMsg({ ok: false, text: err.message }); } finally { setBusy(false); }
  };
  return (
    <form className="card grid enquiry" style={{ gap: 10 }} onSubmit={submit}>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <input required placeholder="Your name" value={f.name} onChange={set('name')} />
      <input required placeholder="Mobile number" inputMode="tel" value={f.phone} onChange={set('phone')} />
      {!compact && <input type="email" placeholder="Email (optional)" value={f.email} onChange={set('email')} />}
      <input placeholder="City / society" value={f.city} onChange={set('city')} />
      {!compact && <textarea placeholder="Tell us what you need" value={f.message} onChange={set('message')} />}
      <button className="btn" disabled={busy}>{busy ? 'Sending...' : button}</button>
      {msg && <div className={msg.ok ? 'ok' : 'error'}>{msg.text}</div>}
      <p className="small muted" style={{ margin: 0 }}>No spam. We only call about your request.</p>
    </form>
  );
}
