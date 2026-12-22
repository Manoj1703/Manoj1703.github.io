// All site copy lives here, so text can be changed without touching components.
// Items flagged `draft: true` (or commented DRAFT) are placeholders to swap before launch.

export const site = {
  name: 'Manoj Karthik',
  url: 'https://manoj1703.github.io', // GitHub Pages for now; change to the real domain once bought (canonical, og:url, og:image and sitemap all read this)
  role: 'Web developer and UI/UX designer',
  email: 'manojkarthik1703@gmail.com',
  phone: '+91 99635 55074',
  phoneHref: '+919963555074',
  whatsapp: 'https://wa.me/919963555074',
  linkedin: 'https://www.linkedin.com/in/manoj-karthik-881695278',
  github: 'https://github.com/Manoj1703',
  timezone: 'Asia/Kolkata', // DRAFT
  location: 'India · working worldwide', // DRAFT
  availability: 'Taking on new projects',
  heroLines: ['I build your first website', 'or rebuild the one you have'],
  subline:
    'Web developer and UI/UX designer helping small businesses, creators and startups get online, look sharp and load fast.',
  experience: [
    // Only facts anyone can check: swap in real client numbers once there are some.
    { n: 100, suffix: '', label: 'Lighthouse SEO score on this site' },
    { n: 14, suffix: '', label: 'tools I design and build with' },
  ],
}

export const process = [
  { n: '01', t: 'Discover', d: 'A call to learn your business, your customers and what the site must do.' },
  { n: '02', t: 'Design', d: 'Wireframes, then a full design you can click through before any code.' },
  { n: '03', t: 'Build', d: 'A fast, mobile-first build with weekly preview links you can share.' },
  { n: '04', t: 'Launch', d: 'Domain, hosting, analytics and a handover so you can edit it yourself.' },
]

export type Project = {
  slug: string
  title: string
  kind: string
  year: string
  role: string
  stack: string
  timeline: string
  url: string
  tint: string // accent colour used for the generated mock-up
  summary: string
  problem: string
  processSteps: string[]
  results: { label: string; from: string; to: string }[]
}

// The first entry is real (this site). The rest are concept projects, labelled "Concept" until real client work replaces them.
export const projects: Project[] = [
  {
    slug: 'this-site',
    title: 'This portfolio',
    kind: 'Real · Design + build',
    year: '2026',
    role: 'Design + build',
    stack: 'React · Three.js · Rapier · GSAP',
    timeline: 'Ongoing',
    url: site.url.replace('https://', ''),
    tint: '#3D5AFE',
    summary: 'The site you are on: 3D parts with real physics that assemble into a wireframe browser as you scroll.',
    problem:
      'A portfolio has to prove the work, not just describe it. The goal was one clear idea, a physics hero that builds into a website, that still loads fast and works on phones.',
    processSteps: [
      'Designed one idea end to end: raw parts, a blueprint, then a finished site in colour.',
      'Built the hero in react-three-fiber with Rapier physics you can grab and throw.',
      'Made it fast: the 3D only loads once the headline has shown, the physics engine is its own .wasm file, and the scene only redraws when something moves.',
      'Fixed the phone layouts and added search and share tags, so links show a proper preview.',
    ],
    results: [
      { label: 'Load on slow phones', from: '9.3s', to: '4.3s' },
      { label: 'Hero 3D drawing', from: 'Every frame', to: 'Only on change' },
      { label: 'Lighthouse SEO', from: 'No share tags', to: '100' },
    ],
  },
  {
    slug: 'brew-and-co',
    title: 'Brew & Co.',
    kind: 'Concept · Upgrade',
    year: '2026',
    role: 'Homepage design',
    stack: 'React · SVG mock-up',
    timeline: 'Practice project',
    url: 'brewandco.cafe',
    tint: '#C9853B',
    summary: 'A homepage concept for a café: an old-style template redesigned around the menu and table booking.',
    problem:
      'Many small cafés still run on old template sites: a PDF menu, no booking and tiny text on phones. I set myself this brief to show how one could be redesigned.',
    processSteps: [
      'Drew a typical old café template as the starting point.',
      'Put the menu on the page as real text instead of a PDF.',
      'Made “Book a table” the clearest button on the page.',
      'Chose warm, dark colours so the coffee stands out.',
    ],
    results: [
      { label: 'Menu', from: 'PDF download', to: 'On the page' },
      { label: 'Table booking', from: 'Phone call', to: 'Clear button' },
      { label: 'Main actions', from: 'Hard to find', to: 'Top of page' },
    ],
  },
  {
    slug: 'studio-mira',
    title: 'Studio Mira',
    kind: 'Concept · Launch',
    year: '2026',
    role: 'Homepage design',
    stack: 'React · SVG mock-up',
    timeline: 'Practice project',
    url: 'studiomira.yoga',
    tint: '#7FA37A',
    summary: 'A homepage concept for a yoga teacher, built around the weekly class timetable.',
    problem:
      'Many yoga teachers take bookings by direct message, so new students cannot see classes or prices first. I set myself this brief to show a simpler way.',
    processSteps: [
      'Started from what a new student needs to know: when, what level and how long.',
      'Put the weekly timetable on the homepage.',
      'Placed a Book button beside each class.',
      'Used soft colours and plenty of space for a calm feel.',
    ],
    results: [
      { label: 'Class times', from: 'Ask by message', to: 'On the homepage' },
      { label: 'Booking', from: 'Message and wait', to: 'Book button' },
      { label: 'Pricing', from: 'Ask by message', to: 'Clear link' },
    ],
  },
  {
    slug: 'northline-tiles',
    title: 'Northline Tiles',
    kind: 'Concept · Launch + Shop',
    year: '2026',
    role: 'Homepage design',
    stack: 'React · SVG mock-up',
    timeline: 'Practice project',
    url: 'northlinetiles.in',
    tint: '#4C6FB0',
    summary: 'A homepage concept for a tile shop, with product filters and WhatsApp order buttons.',
    problem:
      'Many tile shops sell only in person, so customers cannot browse designs and sizes at home. I set myself this brief to show how a simple online shop could look.',
    processSteps: [
      'Listed how people choose tiles: size, finish and room.',
      'Turned those choices into filters above the products.',
      'Showed the tiles laid in a room, not only as samples.',
      'Added “Order on WhatsApp” so the owner could confirm stock personally.',
    ],
    results: [
      { label: 'Browsing', from: 'In the shop', to: 'Online' },
      { label: 'Filters', from: 'None', to: 'Size, finish, room' },
      { label: 'Ordering', from: 'Visit the shop', to: 'WhatsApp button' },
    ],
  },
]

export type Service = {
  id: string
  name: string
  who: string
  timeline: string
  priceINR: string
  priceUSD: string
  color: string
  ink: string
  shape: 'cube' | 'torus' | 'sphere'
  included: { t: string; d: string }[]
}

// Prices are DRAFT.
export const services: Service[] = [
  {
    id: 'launch',
    name: 'Launch',
    who: 'For businesses with no website yet',
    timeline: '2–3 weeks',
    priceINR: '₹15,000',
    priceUSD: '$300',
    color: '#3D5AFE',
    ink: '#FFFFFF',
    shape: 'cube',
    included: [
      { t: 'Up to 5 pages, custom design', d: 'No templates. Designed around your business and your customers.' },
      { t: 'Mobile-first build', d: 'Built for phones first, where most of your visitors are.' },
      { t: 'Contact form and basic SEO', d: 'Enquiries land in your inbox, and Google can find and read every page.' },
      { t: 'Analytics, domain and hosting setup', d: 'Set up in your name, so you always own them.' },
      { t: '1 hour of training', d: 'You learn to change text and images yourself.' },
    ],
  },
  {
    id: 'upgrade',
    name: 'Upgrade',
    who: 'For old or slow websites',
    timeline: '3–5 weeks',
    priceINR: '₹25,000',
    priceUSD: '$500',
    color: '#C6FF3D',
    ink: '#0B0D12',
    shape: 'torus',
    included: [
      { t: 'Audit of your current site', d: 'Speed, mobile, SEO and accessibility, explained in plain language.' },
      { t: 'Redesign', d: 'A fresh look that keeps what your customers already know.' },
      { t: 'Rebuild for speed', d: 'Modern code, compressed images and fast hosting.' },
      { t: 'Content moved over, SEO kept', d: 'Old links redirect, so you keep your Google ranking.' },
      { t: 'Before and after report', d: 'Real numbers showing what changed.' },
    ],
  },
  {
    id: 'care',
    name: 'Care',
    who: 'For any site after launch',
    timeline: 'Monthly',
    priceINR: '₹3,000/mo',
    priceUSD: '$50/mo',
    color: '#FF5A36',
    ink: '#0B0D12',
    shape: 'sphere',
    included: [
      { t: 'Monthly updates and backups', d: 'Software kept current and a backup you can restore any day.' },
      { t: 'Small content changes', d: 'Send new text or photos and they go live within two working days.' },
      { t: 'Speed and security checks', d: 'Monthly checks with a short report.' },
      { t: 'Priority support', d: 'Your messages go to the front of the queue.' },
    ],
  },
]

export const estimator = {
  types: [
    { id: 'first', label: 'First website', weeks: 2, inr: 15000 },
    { id: 'redesign', label: 'Redesign', weeks: 3, inr: 25000 },
    { id: 'landing', label: 'Landing page', weeks: 1, inr: 8000 },
    { id: 'shop', label: 'Online shop', weeks: 4, inr: 35000 },
  ],
  pages: [
    { id: '1', label: '1 page', weeks: 0, inr: 0 },
    { id: '5', label: 'Up to 5', weeks: 0, inr: 0 },
    { id: '10', label: '6–10', weeks: 1, inr: 10000 },
    { id: '20', label: '10+', weeks: 2, inr: 20000 },
  ],
  // Add-on times from the spec; prices are DRAFT.
  features: [
    { id: 'booking', label: 'Booking system', weeks: 1, inr: 6000 },
    { id: 'shop', label: 'Online shop', weeks: 2, inr: 15000 },
    { id: 'blog', label: 'Blog', weeks: 0.5, inr: 4000 },
    { id: 'multi', label: 'Multilingual', weeks: 1, inr: 8000 },
    { id: 'logo', label: 'Logo', weeks: 1, inr: 5000 },
    { id: 'copy', label: 'Copywriting', weeks: 1, inr: 6000 },
  ],
  content: [
    { id: 'ready', label: 'All ready', weeks: 0, inr: 0 },
    { id: 'some', label: 'Some of it', weeks: 0.5, inr: 0 },
    { id: 'none', label: 'Starting from zero', weeks: 1, inr: 0 },
  ],
}

export const about = {
  story: [
    'I started building websites because I liked seeing an idea turn into something people could click.',
    'Today I design and build sites for people who are new to the web, or who have a site that no longer does its job.',
    'I handle everything from the first sketch to launch day, and I explain each step in plain language.',
    'No templates that look like everyone else’s, and no handing you a site you can’t update.',
  ], // DRAFT
  tools: ['Figma', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind', 'GSAP', 'Three.js', 'WordPress', 'Shopify', 'Webflow', 'Vercel'], // DRAFT
}

// Testimonials stay empty until real client quotes exist. The section hides itself while empty.
export const testimonials: { quote: string; name: string; role: string; company: string }[] = []
export const clients: string[] = []

export const faq = [
  { q: 'How long does a website take?', a: 'Most first websites take 2–3 weeks once content is ready. Redesigns take 3–5 weeks.' },
  { q: 'How much does it cost?', a: 'Launch starts at ₹15,000 ($300), Upgrade at ₹25,000 ($500) and Care at ₹3,000 ($50) a month. Use the estimator above or ask for an exact quote.' },
  { q: 'What do I need to prepare?', a: 'Your logo if you have one, photos, and a rough idea of your pages. I can help with the rest.' },
  { q: 'Can I edit the site myself?', a: 'Yes. I set it up so you can change text and images, and show you how.' },
  { q: 'Do you handle hosting and the domain?', a: 'Yes, I set them up in your name so you always own them.' },
  { q: 'What happens after launch?', a: 'You get 30 days of free fixes, then you can join the Care plan or call me when needed.' },
]
