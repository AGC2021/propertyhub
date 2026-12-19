// Original vector illustrations and icons for the public site (hand-built SVG, no external assets).
const P = { blue: '#1d4ed8', sky: '#0ea5e9', light: '#dbeafe', pale: '#eff6ff', amber: '#f59e0b', green: '#22c55e', dark: '#0f172a', white: '#fff' };

export function HeroIllustration(props) {
  return (
    <svg viewBox="0 0 520 400" role="img" aria-label="Homes, keys and a location pin" {...props}>
      <defs>
        <linearGradient id="hg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e0f2fe" /><stop offset="1" stopColor="#f8fafc" /></linearGradient>
        <linearGradient id="hg-tower" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b82f6" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
      </defs>
      <circle cx="270" cy="200" r="185" fill="url(#hg-sky)" />
      <circle cx="420" cy="80" r="26" fill="#fde68a" />
      {/* clouds */}
      <g fill="#fff" opacity=".95"><ellipse cx="140" cy="80" rx="34" ry="13" /><ellipse cx="165" cy="72" rx="22" ry="14" /><ellipse cx="350" cy="120" rx="28" ry="10" /></g>
      {/* back skyline */}
      <g fill="#bfdbfe"><rect x="95" y="170" width="44" height="170" rx="4" /><rect x="380" y="150" width="50" height="190" rx="4" /><rect x="430" y="210" width="34" height="130" rx="4" /></g>
      {/* apartment tower */}
      <rect x="160" y="95" width="120" height="250" rx="8" fill="url(#hg-tower)" />
      <rect x="150" y="88" width="140" height="14" rx="4" fill={P.dark} opacity=".85" />
      {Array.from({ length: 7 }).map((_, r) => Array.from({ length: 3 }).map((__, c) => (
        <rect key={r + '-' + c} x={174 + c * 34} y={115 + r * 30} width="24" height="18" rx="3" fill={(r + c) % 4 === 0 ? '#fde68a' : '#e0f2fe'} opacity={(r + c) % 4 === 0 ? 1 : 0.85} />
      )))}
      <rect x="205" y="315" width="30" height="30" rx="3" fill={P.dark} opacity=".75" />
      {/* villa */}
      <g>
        <rect x="290" y="250" width="110" height="95" rx="4" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M280 255 L345 205 L410 255 Z" fill={P.amber} />
        <rect x="305" y="275" width="26" height="22" rx="3" fill="#bae6fd" />
        <rect x="355" y="275" width="26" height="22" rx="3" fill="#bae6fd" />
        <rect x="333" y="300" width="24" height="45" rx="3" fill={P.blue} />
        <circle cx="351" cy="323" r="2" fill="#fff" />
      </g>
      {/* ground */}
      <rect x="60" y="343" width="420" height="10" rx="5" fill="#94a3b8" opacity=".35" />
      {/* trees */}
      <g><rect x="117" y="300" width="6" height="45" fill="#92400e" /><circle cx="120" cy="295" r="22" fill={P.green} /><circle cx="108" cy="305" r="14" fill="#16a34a" /></g>
      <g><rect x="437" y="305" width="6" height="40" fill="#92400e" /><circle cx="440" cy="300" r="18" fill={P.green} /></g>
      {/* location pin */}
      <g transform="translate(345 120)">
        <path d="M0 -38 C22 -38 34 -22 34 -6 C34 18 0 48 0 48 C0 48 -34 18 -34 -6 C-34 -22 -22 -38 0 -38 Z" fill="#ef4444" />
        <circle cx="0" cy="-6" r="13" fill="#fff" />
        <path d="M-7 -4 L0 -11 L7 -4 V3 H-7 Z" fill="#ef4444" />
      </g>
      {/* key card */}
      <g transform="translate(70 215) rotate(-10)">
        <rect width="92" height="52" rx="10" fill="#fff" stroke="#e2e8f0" />
        <circle cx="24" cy="26" r="11" fill="none" stroke={P.amber} strokeWidth="5" />
        <path d="M35 26 H74 M64 26 V35 M72 26 V33" stroke={P.amber} strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* verified badge */}
      <g transform="translate(455 230)">
        <circle r="26" fill={P.green} />
        <path d="M-11 0 L-3 8 L12 -8" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function OwnerIllustration(props) {
  return (
    <svg viewBox="0 0 360 260" role="img" aria-label="Owner handing over keys" {...props}>
      <circle cx="180" cy="130" r="120" fill={P.pale} />
      <rect x="40" y="215" width="280" height="8" rx="4" fill="#cbd5e1" />
      {/* house */}
      <path d="M110 120 L180 65 L250 120 V215 H110 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
      <path d="M98 125 L180 58 L262 125" stroke={P.blue} strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="165" y="160" width="30" height="55" rx="3" fill={P.blue} />
      <rect x="125" y="135" width="28" height="24" rx="3" fill="#bae6fd" />
      <rect x="207" y="135" width="28" height="24" rx="3" fill="#bae6fd" />
      {/* shield */}
      <g transform="translate(275 70)">
        <path d="M0 -30 L26 -20 V2 C26 20 12 32 0 38 C-12 32 -26 20 -26 2 V-20 Z" fill={P.green} />
        <path d="M-10 2 L-3 9 L11 -6" stroke="#fff" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* rupee coin */}
      <g transform="translate(75 80)">
        <circle r="24" fill={P.amber} /><circle r="18" fill="#fbbf24" />
        <text x="0" y="8" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="sans-serif">₹</text>
      </g>
    </svg>
  );
}

export function TenantIllustration(props) {
  return (
    <svg viewBox="0 0 360 260" role="img" aria-label="Moving in with boxes" {...props}>
      <circle cx="180" cy="130" r="120" fill="#ecfeff" />
      <rect x="40" y="215" width="280" height="8" rx="4" fill="#cbd5e1" />
      {/* door */}
      <rect x="200" y="60" width="90" height="155" rx="6" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="212" y="72" width="66" height="143" rx="3" fill={P.sky} />
      <circle cx="266" cy="145" r="4" fill="#fff" />
      {/* boxes */}
      <g><rect x="70" y="160" width="70" height="55" rx="4" fill="#d6a15c" /><rect x="70" y="160" width="70" height="10" fill="#b7833f" /><rect x="100" y="160" width="10" height="55" fill="#e8c38c" /></g>
      <g><rect x="85" y="115" width="50" height="45" rx="4" fill="#e0b373" /><rect x="105" y="115" width="10" height="45" fill="#f1d3a3" /></g>
      <g><rect x="145" y="180" width="45" height="35" rx="4" fill="#d6a15c" /><rect x="162" y="180" width="10" height="35" fill="#e8c38c" /></g>
      {/* plant */}
      <g><rect x="300" y="190" width="22" height="25" rx="3" fill={P.blue} /><path d="M311 190 C300 170 296 160 300 150 C310 160 312 172 311 190 C314 172 318 160 328 155 C330 168 322 180 311 190" fill={P.green} /></g>
      {/* heart */}
      <path d="M245 40 c-6 -10 -22 -8 -22 4 c0 10 22 22 22 22 s22 -12 22 -22 c0 -12 -16 -14 -22 -4 z" fill="#f43f5e" />
    </svg>
  );
}

// ---------- Icons (24x24 stroke) ----------
const I = ({ children, size = 28, color = 'currentColor', ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{children}</svg>
);
export const Icons = {
  rent: (p) => <I {...p}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /><circle cx="12" cy="14" r="2.2" /><path d="M13.6 15.6 16 18" /></I>,
  lease: (p) => <I {...p}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></I>,
  buy: (p) => <I {...p}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /><path d="M17 3v4M15 5h4" /></I>,
  management: (p) => <I {...p}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></I>,
  keys: (p) => <I {...p}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l2 2M18 5l2 2" /></I>,
  painting: (p) => <I {...p}><rect x="3" y="3" width="15" height="6" rx="1.5" /><path d="M18 6h2v5h-8v3" /><rect x="10.5" y="14" width="3" height="7" rx="1" /></I>,
  cleaning: (p) => <I {...p}><path d="M12 3v7" /><path d="M7 21l1.5-8h7L17 21z" /><path d="M10 17v4M14 17v4" /><path d="M19 4l.7 1.6L21 6l-1.3.4L19 8l-.7-1.6L17 6l1.3-.4z" /></I>,
  pest: (p) => <I {...p}><ellipse cx="12" cy="14" rx="4" ry="6" /><path d="M12 8V6M9 5l1.5 2M15 5l-1.5 2M8 12H4M8 16l-3 2M16 12h4M16 16l3 2" /></I>,
  interiors: (p) => <I {...p}><path d="M4 18v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5" /><path d="M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" /><path d="M3 18h18M5 18v2M19 18v2" /></I>,
  plumbing: (p) => <I {...p}><path d="M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 1 5.4-5.4l-2.6 2.6-2.4-2.4z" /></I>,
  search: (p) => <I {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></I>,
  check: (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></I>,
  rupee: (p) => <I {...p}><path d="M7 5h10M7 9h10M10 5c4 0 4 8 0 8H7l7 7" /></I>,
  chat: (p) => <I {...p}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></I>,
  calendar: (p) => <I {...p}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></I>,
  doc: (p) => <I {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></I>,
  users: (p) => <I {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></I>,
  phone: (p) => <I {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></I>,
  mail: (p) => <I {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></I>,
  pin: (p) => <I {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></I>,
  star: (p) => <I {...p} fill={p?.color || '#f59e0b'} stroke="none"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></I>,
};
