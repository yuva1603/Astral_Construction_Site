export const DEMO_NOTICE = 'Portfolio demo. Nilaveen Estates is a fictional company.';

const photo = (id, w = 1100) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

// Shown until the API answers, so the home page is never empty
export const STARTER_PROJECTS = [
  { slug: 'nilaveen-sealine', name: 'Nilaveen Sealine', location: 'Kanathur, ECR, Chennai', price: '₹7,199/sqft', type: 'residential', status: 'ongoing', bhkTypes: ['2 BHK', '3 BHK'], heroImage: '/images/sealine-dusk.webp' },
  { slug: 'nilaveen-courtyard', name: 'Nilaveen Courtyard', location: 'Ramapuram, Chennai', price: '1.0 Cr Onwards', type: 'residential', status: 'ready', bhkTypes: ['2 BHK', '3 BHK'], heroImage: photo('photo-1600585154340-be6161a56a0c') },
  { slug: 'nilaveen-regent', name: 'Nilaveen Regent', location: 'Nungambakkam, Chennai', price: '3.5 Cr Onwards', type: 'residential', status: 'ongoing', bhkTypes: ['3 BHK', '4 BHK'], heroImage: photo('photo-1600607687939-ce8a6c25118c') },
  { slug: 'nilaveen-greenfield', name: 'Nilaveen Greenfield', location: 'Panapakkam, NH-48', price: '₹1,500/sqft', type: 'plot', status: 'ongoing', bhkTypes: ['Plots'], heroImage: photo('photo-1500382017468-9049fed747ef') },
  { slug: 'nilaveen-workbay', name: 'Nilaveen Workbay', location: 'Guindy, Chennai', price: '12 Cr Onwards', type: 'commercial', status: 'ongoing', bhkTypes: ['Offices', 'Retail'], heroImage: photo('photo-1497366216548-37526070297c') }
].map((p) => ({ ...p, _id: p.slug }));

export const PROJECT_OPTIONS = [
  { value: 'Nilaveen Sealine', label: 'Nilaveen Sealine (ECR)' },
  { value: 'Nilaveen Courtyard', label: 'Nilaveen Courtyard (Ramapuram)' },
  { value: 'Nilaveen Regent', label: 'Nilaveen Regent (Nungambakkam)' },
  { value: 'Nilaveen Greenfield', label: 'Nilaveen Greenfield (NH-48)' },
  { value: 'Nilaveen Tidewater', label: 'Nilaveen Tidewater (Tondiarpet)' },
  { value: 'Nilaveen Garden Court', label: 'Nilaveen Garden Court (Anna Nagar)' },
  { value: 'Nilaveen Shoreline', label: 'Nilaveen Shoreline (Tondiarpet)' },
  { value: 'Nilaveen Workbay', label: 'Nilaveen Workbay (Guindy)' }
];

export const STATUS_LABELS = { ongoing: 'Under construction', completed: 'Completed', upcoming: 'Coming soon', ready: 'Ready to move in' };
export const TYPE_LABELS = { residential: 'Homes', commercial: 'Offices', plot: 'Plots' };
