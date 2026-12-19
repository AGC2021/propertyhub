// Content for service pages. Original copy; edit freely.
export const SERVICES = [
  {
    slug: 'rent', icon: 'rent', group: 'Renting', title: 'Find a home on rent', short: 'Verified flats, villas and builder floors with live availability.',
    intro: 'Search homes that our team has actually visited and checked. Every listing shows live availability, so you never chase a flat that is already taken.',
    points: ['Verified photos, videos and amenities', 'Live status: available now, available from a date or under furnishing', 'Book a site visit at a time that suits you', 'Instant proposal with rent, deposit and all charges upfront', 'Agreement and police verification handled for you'],
    cta: 'Search homes', ctaLink: '/properties?purpose=lease', audience: 'tenant',
  },
  {
    slug: 'lease', icon: 'lease', group: 'Renting', title: 'Lease your property', short: 'Get a verified tenant quickly, with paperwork done for you.',
    intro: 'We market your home on our website, partner portals and social media, show it only to screened tenants, and close the deal with a proper agreement.',
    points: ['Free listing with professional photos', 'Tenant KYC, employer check and police verification', 'Auto-generated rent agreement with your conditions', 'Pre-handover inspection with photo report', 'Pay only after the agreement is signed'],
    cta: 'List your property', ctaLink: '/owners', audience: 'owner',
  },
  {
    slug: 'buy-sell', icon: 'buy', group: 'Buy and sell', title: 'Buy or sell property', short: 'Resale flats, villas and plots with honest guidance.',
    intro: 'Whether you are buying your first home or selling an investment, we help with pricing, site visits, negotiation and documentation.',
    points: ['Market-based price guidance', 'Verified ownership and registration status', 'Site visits and negotiation support', 'Coordination for loans and registration', 'Plots, flats, villas and builder floors'],
    cta: 'Talk to our sales desk', ctaLink: '/contact?service=buy-sell', audience: 'both',
  },
  {
    slug: 'property-management', icon: 'management', group: 'For owners', title: 'Property management', short: 'End-to-end care for NRIs, out-station and busy owners.',
    intro: 'A single point of contact for your property for the whole year: tenant, rent, repairs, renewals and regular inspections.',
    points: ['Tenant finding and free replacement during the year', 'Quarterly inspections with photo reports', 'Rent follow-up and monthly updates', 'Maintenance and society coordination', 'Exit check and deposit settlement'],
    cta: 'See plans', ctaLink: '/owners', audience: 'owner',
  },
  {
    slug: 'key-visit-management', icon: 'keys', group: 'For owners', title: 'Key and visit management', short: 'We hold the keys and show your home when you cannot.',
    intro: 'Already have interested tenants from friends or brokers? We keep your keys safe, show the property and meet tenants on your behalf.',
    points: ['Safe key custody with visit log', 'Visits with the notice time you choose', 'Tenant evaluation on your behalf', 'Agreement and handover support'],
    cta: 'Get started', ctaLink: '/contact?service=key-visit-management', audience: 'owner',
  },
  {
    slug: 'painting', icon: 'painting', group: 'Home services', title: 'Painting', short: 'Interior and exterior painting with clean, on-time work.',
    intro: 'Freshen up a home before a new tenant moves in, or after one moves out. Trained painters, quality brands and a clear quote.',
    points: ['Free site inspection and quote', 'Furniture covering and clean-up included', 'Waterproofing and putty work', 'Fixed timelines'],
    cta: 'Get a free quote', ctaLink: '/contact?service=painting', audience: 'both',
  },
  {
    slug: 'deep-cleaning', icon: 'cleaning', group: 'Home services', title: 'Deep cleaning', short: 'Move-in and move-out cleaning that makes homes feel new.',
    intro: 'Complete home deep cleaning, including kitchen degreasing, bathroom descaling and floor scrubbing, with safe products.',
    points: ['Move-in and move-out packages', 'Kitchen, bathroom and sofa cleaning', 'Trained, verified staff', 'Same-week slots'],
    cta: 'Book cleaning', ctaLink: '/contact?service=deep-cleaning', audience: 'both',
  },
  {
    slug: 'pest-control', icon: 'pest', group: 'Home services', title: 'Pest control', short: 'Safe treatments for cockroaches, termites, bed bugs and more.',
    intro: 'Odourless, family-safe treatments with service warranty, ideal before a new tenant moves in.',
    points: ['General and termite treatment', 'Bed bug and mosquito control', 'Service warranty', 'Annual contracts available'],
    cta: 'Book pest control', ctaLink: '/contact?service=pest-control', audience: 'both',
  },
  {
    slug: 'interiors', icon: 'interiors', group: 'Home services', title: 'Interiors and furnishing', short: 'Furnish a home to rent faster and earn more.',
    intro: 'Semi-furnished and fully furnished packages designed for rental homes: durable, practical and good looking.',
    points: ['Modular kitchen and wardrobes', 'Rental furnishing packages', 'Lighting and fixtures', '3D design on request'],
    cta: 'Plan my interiors', ctaLink: '/contact?service=interiors', audience: 'both',
  },
  {
    slug: 'plumbing-electrical', icon: 'plumbing', group: 'Home services', title: 'Plumbing and electrical', short: 'Quick fixes and installations by verified technicians.',
    intro: 'Leaks, fittings, wiring, geysers and appliances: get it fixed by verified technicians with transparent charges.',
    points: ['Leak and fitting repairs', 'Geyser, fan and light installation', 'Wiring and MCB issues', 'Same-day visits where possible'],
    cta: 'Book a technician', ctaLink: '/contact?service=plumbing-electrical', audience: 'both',
  },
];
export const serviceBySlug = (s) => SERVICES.find((x) => x.slug === s);
