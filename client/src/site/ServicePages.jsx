import { Link, useParams } from 'react-router-dom';
import { Icons } from './Illustrations';
import { SERVICES, serviceBySlug } from './services';
import { EnquiryForm, useBrand } from './Layout';

export function ServicesIndex() {
  const groups = [...new Set(SERVICES.map((s) => s.group))];
  return (
    <>
      <section className="page-hero"><div className="container"><h1>Our services</h1><p>Renting, buying, selling, managing and maintaining homes, all with one trusted team.</p></div></section>
      <div className="container section">
        {groups.map((g) => (
          <div key={g} style={{ marginBottom: 30 }}>
            <h2>{g}</h2>
            <div className="svc-grid">
              {SERVICES.filter((s) => s.group === g).map((s) => { const Ic = Icons[s.icon]; return (
                <Link to={`/services/${s.slug}`} className="svc-card" key={s.slug}><span className="svc-ic"><Ic size={26} color="#1d4ed8" /></span><b>{s.title}</b><span>{s.short}</span></Link>
              ); })}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function ServicePage() {
  const { slug } = useParams();
  const brand = useBrand();
  const s = serviceBySlug(slug);
  if (!s) return <div className="container section"><h2>Service not found</h2><Link to="/services">All services</Link></div>;
  const Ic = Icons[s.icon];
  const interest = s.slug === 'rent' ? 'rent' : s.slug === 'buy-sell' ? 'buy' : ['lease', 'property-management', 'key-visit-management'].includes(s.slug) ? 'list_property' : 'service';
  const others = SERVICES.filter((x) => x.slug !== s.slug && x.group === s.group).concat(SERVICES.filter((x) => x.group !== s.group)).slice(0, 4);
  return (
    <>
      <section className="page-hero">
        <div className="container row" style={{ gap: 16 }}>
          <span className="svc-ic big"><Ic size={40} color="#1d4ed8" /></span>
          <div><div className="small" style={{ opacity: 0.8 }}>{s.group}</div><h1 style={{ margin: 0 }}>{s.title}</h1><p style={{ margin: '6px 0 0' }}>{s.short}</p></div>
        </div>
      </section>
      <div className="container section svc-detail">
        <div>
          <p className="lead-dark">{s.intro}</p>
          <h3>What you get</h3>
          <ul className="ticks">{s.points.map((p) => <li key={p}><Icons.check size={20} color="#16a34a" /> {p}</li>)}</ul>
          <h3>Why choose {brand.companyName}</h3>
          <ul className="ticks">
            <li><Icons.check size={20} color="#16a34a" /> Verified, trained professionals</li>
            <li><Icons.check size={20} color="#16a34a" /> Clear pricing before work starts</li>
            <li><Icons.check size={20} color="#16a34a" /> Updates on WhatsApp at every step</li>
          </ul>
          <div className="row" style={{ marginTop: 16 }}><Link className="btn" to={s.ctaLink}>{s.cta}</Link></div>
          <h3 style={{ marginTop: 30 }}>Other services</h3>
          <div className="svc-grid small-grid">
            {others.map((o) => { const OI = Icons[o.icon]; return <Link key={o.slug} to={`/services/${o.slug}`} className="svc-card"><span className="svc-ic"><OI size={22} color="#1d4ed8" /></span><b>{o.title}</b></Link>; })}
          </div>
        </div>
        <div className="sticky"><EnquiryForm interest={interest} service={interest === 'service' ? s.slug : undefined} title={`Enquire about ${s.title.toLowerCase()}`} button="Request a call back" /></div>
      </div>
    </>
  );
}
