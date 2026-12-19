import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { BHK, FURNISHING, PROPERTY_TYPES } from '../constants';
import PropertyCard from '../components/PropertyCard';

const FIELDS = ['city', 'sector', 'society', 'purpose', 'propertyType', 'bhk', 'furnishing', 'maxRent', 'availableBy'];

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((k) => [k, params.get(k) || ''])));
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setForm(Object.fromEntries(FIELDS.map((k) => [k, params.get(k) || ''])));
    api('/properties/public?' + params.toString())
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const src = params.get('src');
    setParams(Object.fromEntries(Object.entries({ ...form, src }).filter(([, v]) => v)));
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Homes for rent and sale</h1>
          <p>Verified flats, villas, builder floors and plots with live availability.</p>
          <form className="search" onSubmit={submit}>
            <input placeholder="City" value={form.city} onChange={set('city')} />
            <input placeholder="Sector / area" value={form.sector} onChange={set('sector')} />
            <input placeholder="Society" value={form.society} onChange={set('society')} />
            <select value={form.purpose} onChange={set('purpose')}><option value="">Rent or buy</option><option value="lease">Rent / lease</option><option value="sell">Buy</option></select>
            <select value={form.propertyType} onChange={set('propertyType')}><option value="">Any type</option>{PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select>
            <select value={form.bhk} onChange={set('bhk')}><option value="">Any BHK</option>{BHK.filter((b) => b !== 'NA').map((b) => <option key={b}>{b}</option>)}</select>
            <select value={form.furnishing} onChange={set('furnishing')}><option value="">Any furnishing</option>{FURNISHING.map((f) => <option key={f} value={f}>{f.replace('_', ' ')}</option>)}</select>
            <input type="number" placeholder="Max rent (₹)" value={form.maxRent} onChange={set('maxRent')} />
            <label className="f" style={{ gap: 0 }}><input type="date" title="Need it by" value={form.availableBy} onChange={set('availableBy')} /></label>
            <button className="btn">Search</button>
          </form>
        </div>
      </section>
      <div className="container">
        {error && <p className="error">{error}</p>}
        <p className="muted">{loading ? 'Loading...' : `${data.total} properties found`}</p>
        <div className="grid cards">
          {data.items.map((p) => <PropertyCard key={p._id} p={p} to={`/p/${p.code}${params.get('src') ? '?src=' + params.get('src') : ''}`} />)}
        </div>
      </div>
    </>
  );
}
