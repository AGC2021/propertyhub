import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { BHK } from '../constants';
import PropertyCard from '../components/PropertyCard';
import { HeroIllustration, Icons, OwnerIllustration, TenantIllustration } from './Illustrations';
import { SERVICES } from './services';
import { EnquiryForm, useBrand } from './Layout';

const STEPS = {
  tenant: [
    ['search', 'Search verified homes', 'Filter by city, society, BHK, budget and move-in date. Every home shows live availability.'],
    ['calendar', 'Book a visit', 'Pick a time that suits you. We confirm and show you around.'],
    ['doc', 'Get a clear proposal', 'Rent, deposit and all charges on WhatsApp and email right after your visit.'],
    ['check', 'Sign and move in', 'Agreement, police verification and handover done by us.'],
  ],
  owner: [
    ['users', 'Register free', 'Share your property details and choose a plan. No upfront payment.'],
    ['management', 'We verify and list', 'Inspection, photos and a verified listing on our site and partner portals.'],
    ['keys', 'We show and screen', 'Visits handled by us with feedback shared with you. Only screened tenants.'],
    ['rupee', 'Agreement and rent', 'Agreement with your conditions, deposit collected, keys handed over.'],
  ],
};

const WHY = [
  ['management', 'Verified on both sides', 'Homes are checked by our team, and tenants go through KYC, employer check and police verification.'],
  ['calendar', 'Live availability', 'See if a home is available now, from a date, or under furnishing. No more "already rented".'],
  ['chat', 'Updates on WhatsApp', 'Visit feedback, proposals and agreement links reach you where you already are.'],
  ['doc', 'Paperwork handled', 'Auto-generated rent agreement with your own conditions, and police verification letter.'],
  ['rupee', 'Transparent pricing', 'All charges shown upfront. Owners pay only after the agreement is signed.'],
  ['plumbing', 'Care after move-in', 'Painting, cleaning, pest control and repairs from one trusted team.'],
];

const TESTIMONIALS = [
  ['Owner, Sector 62 (sample)', 'Got a verified tenant in under two weeks while I was abroad. The inspection report with photos gave me complete peace of mind.'],
  ['Tenant, Gurugram (sample)', 'What I saw online is exactly what I got. The proposal had every charge listed, and the agreement was ready the same week.'],
  ['Owner, Greater Noida (sample)', 'The property management plan takes care of everything: rent follow-ups, repairs and renewals. One call and it is sorted.'],
];

export default function Landing() {
  const brand = useBrand();
  const nav = useNavigate();
  const [q, setQ] = useState({ city: '', purpose: 'lease', bhk: '', maxRent: '' });
  const [featured, setFeatured] = useState([]);
  const [tab, setTab] = useState('tenant');
  useEffect(() => { api('/properties/public').then((d) => setFeatured(d.items.slice(0, 6))).catch(() => {}); }, []);
  const set = (k) => (e) => setQ({ ...q, [k]: e.target.value });
  const search = (e) => { e.preventDefault(); nav('/properties?' + new URLSearchParams(Object.entries(q).filter(([, v]) => v))); };

  return (
    <>
      <section className="hero2">
        <div className="container hero-grid">
          <div>
            <span className="pill">✔ Verified homes · Verified tenants</span>
            <h1>Renting made simple, safe and stress-free</h1>
            <p className="lead">Find a verified home with live availability, or let {brand.companyName} find the right tenant and take care of your property, end to end.</p>
            <form className="hero-search" onSubmit={search}>
              <select value={q.purpose} onChange={set('purpose')}><option value="lease">Rent</option><option value="sell">Buy</option></select>
              <input placeholder="City, sector or society" value={q.city} onChange={set('city')} />
              <select value={q.bhk} onChange={set('bhk')}><option value="">Any BHK</option>{BHK.filter((b) => b !== 'NA').map((b) => <option key={b}>{b}</option>)}</select>
              <button className="btn"><Icons.search size={18} /> Search</button>
            </form>
            <div className="row hero-ctas">
              <Link className="btn secondary" to="/owners">I'm an owner: list my property</Link>
              <Link className="link-arrow" to="/services">Explore all services →</Link>
            </div>
          </div>
          <HeroIllustration className="hero-art" />
        </div>
      </section>

      <section className="container stats">
        {[['24 hrs', 'to list a verified property'], ['100%', 'tenant KYC and police verification'], ['0', 'upfront fees for owners'], ['1', 'contact for everything']].map(([n, t]) => (
          <div key={t}><b>{n}</b><span>{t}</span></div>
        ))}
      </section>

      <section className="container section">
        <div className="section-head"><h2>Everything your home needs, in one place</h2><p>From finding a tenant to fixing a leak, one trusted team.</p></div>
        <div className="svc-grid">
          {SERVICES.map((s) => { const Ic = Icons[s.icon]; return (
            <Link to={`/services/${s.slug}`} className="svc-card" key={s.slug}>
              <span className="svc-ic"><Ic size={26} color="#1d4ed8" /></span>
              <b>{s.title}</b><span>{s.short}</span>
            </Link>
          ); })}
        </div>
      </section>

      <section className="band">
        <div className="container section">
          <div className="section-head"><h2>How it works</h2>
            <div className="tabs"><button className={tab === 'tenant' ? 'on' : ''} onClick={() => setTab('tenant')}>For tenants</button><button className={tab === 'owner' ? 'on' : ''} onClick={() => setTab('owner')}>For owners</button></div>
          </div>
          <div className="how-grid">
            {tab === 'tenant' ? <TenantIllustration className="how-art" /> : <OwnerIllustration className="how-art" />}
            <ol className="steps">
              {STEPS[tab].map(([ic, t, d], i) => { const Ic = Icons[ic]; return (
                <li key={t}><span className="step-n">{i + 1}</span><div><b><Ic size={18} color="#1d4ed8" /> {t}</b><p>{d}</p></div></li>
              ); })}
              <Link className="btn" to={tab === 'tenant' ? '/properties?purpose=lease' : '/owners'}>{tab === 'tenant' ? 'Find a home' : 'See owner plans'}</Link>
            </ol>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="container section">
          <div className="section-head row"><h2 style={{ margin: 0 }}>Featured homes</h2><div className="spacer" /><Link className="link-arrow" to="/properties">View all →</Link></div>
          <div className="grid cards">{featured.map((p) => <PropertyCard key={p._id} p={p} />)}</div>
        </section>
      )}

      <section className="container section">
        <div className="section-head"><h2>Why {brand.companyName}</h2><p>Built for owners who want peace of mind and tenants who want no surprises.</p></div>
        <div className="why-grid">
          {WHY.map(([ic, t, d]) => { const Ic = Icons[ic]; return <div className="why" key={t}><span className="svc-ic"><Ic size={24} color="#1d4ed8" /></span><b>{t}</b><p>{d}</p></div>; })}
        </div>
      </section>

      <section className="band">
        <div className="container section">
          <div className="section-head"><h2>What our customers say</h2><p className="small">Sample reviews shown until real ones are collected.</p></div>
          <div className="why-grid">
            {TESTIMONIALS.map(([who, text]) => (
              <figure className="quote" key={who}>
                <div>{[1, 2, 3, 4, 5].map((i) => <Icons.star key={i} size={16} />)}</div>
                <blockquote>“{text}”</blockquote>
                <figcaption>{who}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="cta-split">
          <div className="cta-card owner">
            <OwnerIllustration className="cta-art" />
            <h3>Own a property?</h3>
            <p>Get a verified tenant faster, with zero upfront fee. Or let us manage it end to end.</p>
            <Link className="btn" to="/owners">See plans and register</Link>
          </div>
          <div className="cta-card tenant">
            <TenantIllustration className="cta-art" />
            <h3>Looking for a home?</h3>
            <p>Tell us your budget and preferred area, and we will shortlist verified homes for you.</p>
            <EnquiryForm interest="rent" title="Get matching homes" button="Find homes for me" compact />
          </div>
        </div>
      </section>
    </>
  );
}
