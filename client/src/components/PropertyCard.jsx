import { Link } from 'react-router-dom';
import { inr, label, fmtDate, mediaUrl } from '../api';
import { STATUS_COLOR } from '../constants';

export function StatusBadge({ p }) {
  const text = p.status === 'available_from' && p.availableFrom ? 'Available from ' + fmtDate(p.availableFrom) : label(p.status);
  return <span className={'badge ' + (STATUS_COLOR[p.status] || 'gray')}>{text}</span>;
}

export function priceLine(p) {
  if (p.purpose === 'sell') return inr(p.expectedSaleRate);
  return inr(p.expectedRent) + ' /month';
}

export default function PropertyCard({ p, to }) {
  const img = p.media?.find((m) => m.kind === 'image');
  return (
    <Link to={to || `/p/${p.code}`} className="card pcard" style={{ color: 'inherit' }}>
      <div className="img" style={img ? { backgroundImage: `url(${mediaUrl(img.url)})` } : { background: 'linear-gradient(150deg,#eff6ff,#e0f2fe)' }}>
        {!img && (
          <svg viewBox="0 0 120 80" width="55%" aria-label="Photos coming soon">
            <rect x="0" y="72" width="120" height="4" rx="2" fill="#cbd5e1" />
            {p.propertyType === 'villa' || p.propertyType === 'independent_house' ? (
              <g><rect x="30" y="38" width="60" height="34" fill="#fff" stroke="#93c5fd" /><path d="M24 40 60 14 96 40Z" fill="#f59e0b" /><rect x="54" y="50" width="12" height="22" fill="#1d4ed8" /></g>
            ) : p.propertyType === 'plot' ? (
              <g><rect x="20" y="50" width="80" height="22" fill="#bbf7d0" stroke="#22c55e" strokeDasharray="4 3" /><path d="M60 22c8 0 12 6 12 11 0 9-12 19-12 19S48 42 48 33c0-5 4-11 12-11z" fill="#ef4444" /></g>
            ) : (
              <g><rect x="38" y="10" width="44" height="62" rx="3" fill="#3b82f6" />{[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={r + '' + c} x={45 + c * 18} y={17 + r * 13} width="12" height="8" rx="1" fill="#e0f2fe" />))}</g>
            )}
          </svg>
        )}
      </div>
      <div className="body">
        <div className="row"><StatusBadge p={p} />{p.verified && <span className="badge blue">✔ Verified</span>}</div>
        <div className="price">{priceLine(p)}</div>
        <div style={{ fontWeight: 600 }}>{p.title}</div>
        <div className="small muted">{[p.society, p.sector, p.city].filter(Boolean).join(', ')}</div>
        <div className="small muted">
          {[p.bhk !== 'NA' && p.bhk, label(p.furnishing), p.bathrooms && `${p.bathrooms} bath`, p.carpetArea && `${p.carpetArea} ${p.areaUnit}`].filter(Boolean).join(' · ')}
        </div>
      </div>
    </Link>
  );
}
