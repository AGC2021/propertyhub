import { Link, useSearchParams } from 'react-router-dom';
import { HeroIllustration, Icons, OwnerIllustration } from './Illustrations';
import { serviceBySlug } from './services';
import { EnquiryForm, useBrand } from './Layout';

export function Owners() {
  const b = useBrand();
  const plans = b.ownerPlans?.options || [];
  const comparison = b.ownerPlans?.comparison || [];
  return (
    <>
      <section className="page-hero">
        <div className="container hero-grid">
          <div>
            <h1>Rent out your property without the hassle</h1>
            <p>Verified tenants, proper agreements and complete care for your home. No upfront payment: you pay only after the agreement is signed.</p>
            <a className="btn secondary" href="#register">Register your property free</a>
          </div>
          <OwnerIllustration className="hero-art" />
        </div>
      </section>
      <div className="container section" id="plans">
        <div className="section-head"><h2>Choose your plan</h2><p>Simple, transparent plans for every owner.</p></div>
        <div className="plan-grid">
          {plans.map((p) => (
            <div key={p.code} className={'plan' + (p.recommended ? ' rec' : '')}>
              {p.recommended && <span className="plan-badge">Most popular</span>}
              <h3>{p.shortName || p.title}</h3>
              <div className="plan-price">{p.charge}</div>
              <div className="small muted">{p.chargeNote}</div>
              {p.bestFor && <p className="small"><b>Best for:</b> {p.bestFor}</p>}
              <ul className="ticks">{(p.points || []).slice(0, 5).map((x) => <li key={x}><Icons.check size={18} color="#16a34a" /> {x}</li>)}</ul>
              <a className={'btn ' + (p.recommended ? '' : 'secondary')} href="#register">Choose {p.shortName || 'plan'}</a>
            </div>
          ))}
        </div>
        {comparison.length > 0 && (
          <div className="table-wrap" style={{ marginTop: 24 }}>
            <table>
              <thead><tr><th>What you get</th>{plans.map((p) => <th key={p.code} style={{ textAlign: 'center' }}>{p.shortName}</th>)}</tr></thead>
              <tbody>{comparison.map((r) => <tr key={r.feature}><td>{r.feature}</td>{plans.map((p) => <td key={p.code} style={{ textAlign: 'center' }}>{r.includedIn?.includes(p.code) ? <Icons.check size={20} color="#16a34a" /> : <span className="muted">–</span>}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
        {b.ownerPlans?.note && <p className="ok" style={{ marginTop: 16 }}>{b.ownerPlans.note}</p>}
      </div>
      <div className="band" id="register">
        <div className="container section svc-detail">
          <div>
            <h2>Register your property</h2>
            <p>Share your details and a property manager will call you to understand your preferences, inspect the home and start marketing it.</p>
            <ul className="ticks">
              {['Free inspection and professional photos', 'Listed on our website and partner portals within 24 hours', 'Only screened, verified tenants visit your home', 'Agreement with your own conditions, generated for you'].map((x) => <li key={x}><Icons.check size={20} color="#16a34a" /> {x}</li>)}
            </ul>
          </div>
          <EnquiryForm interest="list_property" title="Register free" button="Register my property" />
        </div>
      </div>
    </>
  );
}

export function About() {
  const b = useBrand();
  return (
    <>
      <section className="page-hero"><div className="container"><h1>About {b.companyName}</h1><p>We make renting simple, safe and transparent for owners and tenants.</p></div></section>
      <div className="container section svc-detail">
        <div>
          <p className="lead-dark">{b.companyName} is a full-service residential property company. We help owners find verified tenants and buyers, manage their homes end to end, and keep them in great shape with trusted home services.</p>
          <p>Renting in India often means unverified listings, surprise charges, endless calls and messy paperwork. We built our platform to fix that: every home is checked by our team, availability is live, proposals list every charge upfront, and agreements and police verification are generated for you.</p>
          <h3>What we stand for</h3>
          <div className="why-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
            {[['management', 'Trust', 'Verification on both sides, every time.'], ['rupee', 'Transparency', 'No hidden charges. Pay after the service is delivered.'], ['users', 'Care', 'One point of contact who knows your home.']].map(([ic, t, d]) => { const Ic = Icons[ic]; return <div className="why" key={t}><span className="svc-ic"><Ic size={24} color="#1d4ed8" /></span><b>{t}</b><p>{d}</p></div>; })}
          </div>
          <div className="row" style={{ marginTop: 20 }}><Link className="btn" to="/contact">Talk to us</Link><Link className="btn secondary" to="/services">Our services</Link></div>
        </div>
        <HeroIllustration style={{ width: '100%' }} />
      </div>
    </>
  );
}

export function Contact() {
  const b = useBrand();
  const [params] = useSearchParams();
  const svc = serviceBySlug(params.get('service'));
  const interest = svc ? (svc.slug === 'buy-sell' ? 'buy' : svc.slug === 'key-visit-management' ? 'list_property' : 'service') : 'general';
  return (
    <>
      <section className="page-hero"><div className="container"><h1>Contact us</h1><p>Call, WhatsApp or send a message. We usually respond within an hour during working hours.</p></div></section>
      <div className="container section svc-detail">
        <div className="grid" style={{ gap: 14 }}>
          {b.companyPhone && <a className="contact-row" href={`tel:${b.companyPhone.replace(/\s/g, '')}`}><span className="svc-ic"><Icons.phone size={22} color="#1d4ed8" /></span><div><b>Customer care</b><div>{b.companyPhone}</div></div></a>}
          {b.whatsappNumber && <a className="contact-row" href={`https://wa.me/${b.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><span className="svc-ic"><Icons.chat size={22} color="#16a34a" /></span><div><b>WhatsApp</b><div>Chat with us</div></div></a>}
          {b.companyEmail && <a className="contact-row" href={`mailto:${b.companyEmail}`}><span className="svc-ic"><Icons.mail size={22} color="#1d4ed8" /></span><div><b>Email</b><div>{b.companyEmail}</div></div></a>}
          {b.companyAddress && <div className="contact-row"><span className="svc-ic"><Icons.pin size={22} color="#1d4ed8" /></span><div><b>Office</b><div>{b.companyAddress}</div></div></div>}
          {(b.contacts || []).filter((c) => c.phone).map((c) => (
            <a key={c.department} className="contact-row" href={`tel:${c.phone.replace(/\s/g, '')}`}><span className="svc-ic"><Icons.users size={22} color="#1d4ed8" /></span><div><b>{c.department}</b><div>{c.name} · {c.phone}</div></div></a>
          ))}
        </div>
        <EnquiryForm interest={interest} service={interest === 'service' ? svc?.slug : undefined} title={svc ? `Enquire about ${svc.title.toLowerCase()}` : 'Send us a message'} button="Send" />
      </div>
    </>
  );
}
