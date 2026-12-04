const http = require('http');
const fs = require('fs');
const path = require('path');
const seoEngine = require('./seo-engine');

const PORT = Number(process.env.PORT) || 3000;
const SITE_URL = (process.env.SITE_URL || 'https://accounthealthappeals.com').replace(/\/$/, '');
const CANONICAL_HOST = new URL(SITE_URL).host;
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const PAYPAL_ME_URL = (process.env.PAYPAL_ME_URL || '').replace(/\/$/, '');

const DATA_DIR = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const GUIDES_FILE = path.join(DATA_DIR, 'guides.json');
const BLOG_FILE = path.join(DATA_DIR, 'blog.json');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');

const ALLOWED_PDFS = new Set([
  'Amazon_Reinstatement_POA_Kit.pdf',
  'Brand_Ungating_Verification_Pack.pdf',
  'Store_SEO_Launch_Blueprint.pdf'
]);

const DIGITAL_PRODUCTS = {
  'prod-poa': {
    id: 'prod-poa',
    name: 'Amazon Reinstatement & POA Kit',
    priceCents: 6900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Structured Plan of Action templates for Section 3, IP, Authenticity, and ODR suspensions + invoice audit checklist.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'prod-ungate': {
    id: 'prod-ungate',
    name: 'Brand Ungating Verification Pack',
    priceCents: 7900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Authorized distributor vetting checklist, Letter of Authorization (LOA) templates, and invoice compliance specs.',
    files: ['Brand_Ungating_Verification_Pack.pdf']
  },
  'prod-seo': {
    id: 'prod-seo',
    name: 'Store SEO & Launch Blueprint',
    priceCents: 4900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Technical SEO schema, collection page templates, conversion CRO checklist, and product-page copy formulas.',
    files: ['Store_SEO_Launch_Blueprint.pdf']
  },
    'svc-ungating': {
    id: 'svc-ungating',
    name: 'Amazon Brand & Category Ungating (1 Brand)',
    priceCents: 19900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Invoice compliance audit, LOA structure, and Seller Central ungating packet (24-48 hr turnaround).',
    files: ['Brand_Ungating_Verification_Pack.pdf']
  },
  'svc-asin': {
    id: 'svc-asin',
    name: 'ASIN Suppression & Buy Box Recovery (Start Deposit)',
    priceCents: 49500,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Root-cause catalog audit, compliance documentation review, and custom reinstatement submission.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-ahr': {
    id: 'svc-ahr',
    name: 'Account Health & 180-Day IP Defense (Start Deposit)',
    priceCents: 75000,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Chain-of-custody invoice audit, AHR violation defense, and custom Plan of Action (24-72 hr review).',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-section3': {
    id: 'svc-section3',
    name: 'Section 3 Reinstatement — Immediate Start Retainer',
    priceCents: 129500,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Priority same-day intake, full supply-chain & video verification prep, and custom Section 3 appeal.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'prod-bundle-all': {
    id: 'prod-bundle-all',
    name: 'Complete 3-Kit Seller Bundle (Save $48)',
    priceCents: 14900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'All three commercial PDF playbooks in one download: Amazon Reinstatement & POA Kit, Brand Ungating Verification Pack, and Store SEO & Launch Blueprint.',
    files: [
      'Amazon_Reinstatement_POA_Kit.pdf',
      'Brand_Ungating_Verification_Pack.pdf',
      'Store_SEO_Launch_Blueprint.pdf'
    ]
  },
  'prod-dir': {
    id: 'prod-dir',
    name: 'All-Access Seller Directory',
    priceCents: 3900,
    mode: 'subscription',
    billing: '/month',
    desc: 'Full access to vetted wholesale suppliers, ungating updates, policy change alerts, and every template in the library.',
    files: [
      'Amazon_Reinstatement_POA_Kit.pdf',
      'Brand_Ungating_Verification_Pack.pdf',
      'Store_SEO_Launch_Blueprint.pdf'
    ]
  }
};

const SERVICE_PAGES = {
  'amazon-section-3-reinstatement': {
    slug: 'amazon-section-3-reinstatement',
    title: 'Amazon Section 3 Reinstatement & Video Verification Appeal Service',
    metaDescription: 'Suspended under Amazon BSA Section 3? Get an operator-led root-cause audit, 365-day invoice chain-of-custody review, custom Plan of Action, and video verification prep ($1,295–$2,495).',
    eyebrow: 'Amazon Section 3 Specialists • Transparent Pricing ($1,295–$2,495)',
    priceRange: '$1,295 – $2,495',
    turnaround: '24–72 Hours',
    relatedProductId: 'prod-poa',
    summary: 'Calm, forensic Section 3 reinstatement led by veteran Amazon operators with 27 combined years on the platform—built to beat bloated $3,000–$5,000 agency retainers.',
    deliverables: [
      'Line-by-line Performance Notification & Account Health forensic root-cause audit (identifying which of the 6 Section 3 triggers fired)',
      'Complete 365-day supplier invoice, bank statement, EIN, and utility-bill character-match verification before anything is uploaded',
      'Custom, 1–2 page reviewer-ready Plan of Action (Root Cause, Completed Corrective Actions, Systemic Preventive Controls)',
      '1-on-1 Live Virtual Video Verification Interview prep & document-staging checklist so you pass on-camera review',
      'Follow-up response handling through Amazon review cycles—no generic templates, no hidden hourly billing'
    ],
    faqs: [
      { q: 'How does your pricing compare to eGrowth Partners or Amazon law firms?', a: 'Traditional agencies publish $2,750 (standard) to $5,000 (expedited) for account reinstatement. Our operator-led Section 3 cases are transparently priced at $1,295–$2,495 with zero agency bloat, and DIY sellers can start with our $69 POA Kit.' },
      { q: 'Can you help if my funds are frozen after a Section 3 deactivation?', a: 'Yes. We align your identity, banking, and supply-chain documentation for both primary reinstatement and the 90-day funds disbursement verification interview.' }
    ]
  },
  'amazon-account-health-appeal': {
    slug: 'amazon-account-health-appeal',
    title: 'Amazon Account Health Appeal & 180-Day IP Violation Defense',
    metaDescription: 'Protect your Amazon Account Health Rating (AHR) and clear IP, trademark, authenticity, and policy violations before hitting Amazon’s 180-day 3-strike deactivation tripwire ($750–$1,650).',
    eyebrow: 'Account Health Rating (AHR) & IP Defense • $750–$1,650',
    priceRange: '$750 – $1,650',
    turnaround: '24–48 Hours',
    relatedProductId: 'prod-poa',
    summary: 'Proactive and emergency violation removal for Intellectual Property complaints, Suspected IP bots, Used Sold as New, and Product Condition defects—protecting your AHR before suspension strikes.',
    deliverables: [
      'Full 180-day Account Health Dashboard & Repeat Violation Tripwire sweep across active and inactive SKUs',
      'Targeted separation of bot-triggered Suspected IP vs. rights-owner Received IP complaints',
      'Invoice + Letter of Authorization (LOA) compliance audit and polite, factual rights-owner retraction outreach templates',
      'Clean, single-thread Account Health submissions designed to restore AHR points cleanly'
    ],
    faqs: [
      { q: 'Does deleting a listing remove an Account Health violation?', a: 'No. Deleting an ASIN leaves the policy defect on your Account Health Rating for 180 days and still counts toward repeat-violation deactivation. Each violation must be properly appealed or resolved.' },
      { q: 'How fast do AHR appeals clear?', a: 'Most well-documented IP and authenticity appeals receive an initial Amazon response within 24 to 72 hours.' }
    ]
  },
  'amazon-brand-ungating': {
    slug: 'amazon-brand-ungating',
    title: 'Amazon Brand & Category Ungating Service ($199/Brand)',
    metaDescription: 'Get approved to sell gated brands and restricted categories on Amazon (Apparel, Toys, Grocery, Topicals) with vetted distributor invoice audits and Error 5665/5461 fixes ($199/brand or $499/3-pack).',
    eyebrow: 'Brand & Category Ungating • $199/Brand ($499 / 3-Pack)',
    priceRange: '$199 / brand ($499 for 3)',
    turnaround: '24–48 Hours',
    relatedProductId: 'prod-ungate',
    summary: 'Stop burning distributor invoices on auto-rejections. We audit your supplier chain, invoice formatting, quantity thresholds, and Seller Central entity alignment before submission.',
    deliverables: [
      'Pre-submission distributor & invoice audit (180-day freshness, 10+ unit verification, exact Seller Central address/entity match)',
      'Letter of Authorization (LOA) & CPC/TIC product safety documentation checklist for Toys, Grocery, Topicals, and Apparel',
      'Resolution for stubborn catalog blocks including Error 5665, Error 5461, Error 8541, and Error 8572',
      'Direct Seller Central application submission guidance and follow-up troubleshooting'
    ],
    faqs: [
      { q: 'Do you sell fake invoices or guarantee brand approval?', a: 'Never. We strictly work with 100% genuine, unaltered invoices from legitimate wholesalers and authorized distributors—and we verify every detail before you submit so you do not trigger a forged-document flag.' },
      { q: 'What if I want to ungate multiple brands?', a: 'Our 3-Brand Ungating Pack is $499 ($166/brand), or DIY resellers can grab the Brand Ungating Verification Pack PDF for $79.' }
    ]
  },
  'amazon-asin-suppression-recovery': {
    slug: 'amazon-asin-suppression-recovery',
    title: 'Amazon ASIN Suppression, Buy Box Loss & Flat-File Recovery',
    metaDescription: 'Fix suppressed Amazon listings, High Pricing Errors, lost Featured Offer (Buy Box), and broken parent-child variations with operator-led flat-file & COSMO/Rufus catalog recovery ($495–$995).',
    eyebrow: 'ASIN & Buy Box Recovery • $495–$995',
    priceRange: '$495 – $995',
    turnaround: '24–72 Hours',
    relatedProductId: 'prod-seo',
    summary: 'Get suppressed revenue-producing ASINs back live and restore Buy Box eligibility using clean Category Listings Report diagnostics, full-update flat files, and COSMO/Rufus semantic alignment.',
    deliverables: [
      'Category Listings Report (CLR) forensic audit to pinpoint hidden missing attributes, browse-node errors, or pricing blocks',
      'Clean flat-file partial/full update rebuilds to resolve Error 8541, broken variations, and search suppression',
      'Buy Box / Featured Offer eligibility recovery after pricing rule changes or title/image edits',
      'COSMO & Rufus AI backend attribute optimization so your recovered ASIN ranks in conversational shopping results'
    ],
    faqs: [
      { q: 'Why did my Buy Box disappear even though I am the only seller?', a: 'Amazon frequently suppresses the Featured Offer due to external reference-price scraping (High Pricing Error), sudden title/image edits, or ODR/LSR metric drift. We diagnose the exact trigger and restore eligibility.' }
    ]
  }
};

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.warn('writeJson skipped:', err.message);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const SSR_STYLES = `
  :root { --canopy:#0d3b34; --cenote:#0f8b8d; --sand:#faf7f1; --sand2:#f2ebe0; --ink:#17302c; --muted:#4b6460; --border:#d9ccb8; }
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0e4a47;color:var(--ink);line-height:1.68;min-height:100vh;display:flex;flex-direction:column;position:relative;isolation:isolate}
  .tulum-bg{position:fixed;inset:0;z-index:0;background:url('/tulum-bg.jpg') center 40%/cover no-repeat;transform:scale(1.01)}
  .tulum-veil{position:fixed;inset:0;z-index:1;background:linear-gradient(180deg,rgba(9,42,39,.72) 0%,rgba(242,247,245,.90) 32%,rgba(250,247,241,.95) 100%);pointer-events:none}
  header,main,footer{position:relative;z-index:2}
  a{color:var(--cenote);text-decoration:none} a:hover{text-decoration:underline}
  .wrap{width:min(960px,92vw);margin:0 auto}
  header{background:var(--canopy);color:#fff;border-bottom:1px solid rgba(255,255,255,.14);position:sticky;top:0;z-index:30}
  .nav{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 0;flex-wrap:wrap}
  .brand{color:#fff;font-weight:800;font-size:1.05rem;letter-spacing:-.01em}
  .nav-links{display:flex;gap:16px;font-size:.9rem;flex-wrap:wrap;align-items:center}
  .nav-links a{color:#d8f1ee;font-weight:600}
  .nav-cta{background:var(--cenote);color:#fff!important;padding:7px 14px;border-radius:999px;font-weight:700}
  main{flex:1;padding:36px 0 60px}
  .crumbs{font-size:.82rem;color:var(--muted);margin-bottom:14px}
  .eyebrow{display:inline-block;font-size:.75rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--cenote);background:#e6f5f4;padding:4px 10px;border-radius:999px;margin-bottom:12px}
  h1{font-family:Georgia,serif;font-size:clamp(1.75rem,3.6vw,2.5rem);line-height:1.18;color:var(--canopy);margin-bottom:14px}
  h2{font-family:Georgia,serif;font-size:1.4rem;color:var(--canopy);margin:26px 0 10px}
  h3{font-family:Georgia,serif;font-size:1.12rem;color:var(--canopy);margin-bottom:6px}
  p{margin-bottom:14px;color:var(--ink)}
  .lead{font-size:1.08rem;color:var(--muted);margin-bottom:22px}
  .card{background:#fff;border:1px solid var(--border);border-radius:18px;padding:24px;margin-bottom:22px;box-shadow:0 8px 24px rgba(13,59,52,.06)}
  .trust-bar{background:#e6f5f4;border:1px solid #bfe3e1;border-radius:14px;padding:14px 18px;font-size:.88rem;color:var(--canopy);margin-bottom:22px}
  .steps{list-style:none;display:grid;gap:12px}
  .steps li{display:flex;gap:12px;align-items:flex-start}
  .step-num{width:26px;height:26px;border-radius:50%;background:var(--canopy);color:#fff;font-size:.8rem;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px}
  .cta-box{background:linear-gradient(135deg,#0d3b34,#145249);color:#fff;border-radius:20px;padding:26px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;margin:26px 0}
  .cta-box p{color:#d5efec;margin-bottom:0}
  .btn{display:inline-block;padding:11px 18px;border-radius:12px;font-weight:700;font-size:.92rem;border:none;cursor:pointer;text-align:center}
  .btn-primary{background:#16a3a5;color:#fff} .btn-primary:hover{background:#0f8b8d;text-decoration:none}
  .btn-ghost{background:rgba(255,255,255,.14);color:#fff} .btn-ghost:hover{background:rgba(255,255,255,.24);text-decoration:none}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
  .faq-item{border-top:1px solid var(--border);padding:14px 0}
  .faq-item:first-child{border-top:none;padding-top:0}
  table{width:100%;border-collapse:collapse;font-size:.92rem;background:#fff;border-radius:14px;overflow:hidden;border:1px solid var(--border)}
  th,td{padding:12px 14px;text-align:left;border-bottom:1px solid #ece3d5;vertical-align:top}
  th{background:var(--canopy);color:#fff;font-weight:700}
  tr:nth-child(even) td{background:#fcfaf6}
  .highlight-row td{background:#e6f5f4!important;font-weight:600}
  footer{background:var(--canopy);color:#cce6e2;padding:26px 0;font-size:.84rem;margin-top:auto}
  footer a{color:#fff}
  .footer-flex{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;align-items:center}
  .table-wrap{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:14px;border:1px solid var(--border);background:#fff;margin-bottom:20px}
  .table-wrap table{border:none;border-radius:0;min-width:640px}
  .ssr-mobile-bar{display:none;position:fixed;left:0;right:0;bottom:0;z-index:60;background:rgba(13,59,52,.97);border-top:1px solid rgba(255,255,255,.18);padding:10px 14px calc(10px + env(safe-area-inset-bottom));gap:10px;box-shadow:0 -8px 24px rgba(0,0,0,.22)}
  .ssr-mobile-bar a{flex:1;min-height:46px;display:inline-flex;align-items:center;justify-content:center;border-radius:12px;font-weight:700;font-size:.95rem;text-decoration:none}
  .ssr-mb-p{background:#16a3a5;color:#fff}
  .ssr-mb-s{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.22)}
  @media (min-width:1025px){
    body{font-size:17px}
    .wrap{width:min(1040px,92vw)}
    p,li{font-size:1.02rem;line-height:1.72}
  }
  @media (max-width:1024px) and (min-width:641px){
    body{font-size:16.5px}
    .wrap{width:94vw}
    .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .nav-links a,.btn{min-height:44px;display:inline-flex;align-items:center}
  }
  @media (max-width:640px){
    body{font-size:16px}
    .wrap{width:92vw}
    .nav{padding:10px 0;gap:10px}
    .nav-links{gap:8px;width:100%}
    .nav-links a{font-size:.9rem;padding:8px 10px;min-height:42px;display:inline-flex;align-items:center;background:rgba(255,255,255,.08);border-radius:10px}
    main{padding:22px 0 36px}
    h1{font-size:1.72rem;line-height:1.2}
    h2{font-size:1.3rem}
    .card{padding:18px 16px;border-radius:16px}
    .cta-box{padding:20px 16px;flex-direction:column;align-items:stretch}
    .cta-box .btn{width:100%;min-height:46px}
    .btn{min-height:46px;font-size:.96rem}
    .grid{grid-template-columns:1fr}
    .ssr-mobile-bar{display:flex}
    footer{padding-bottom:92px}
  }
`;

const SSR_BEACON = `
<script>
(function(){
  var s=Date.now(),m=0;
  function send(p){try{var b=JSON.stringify(p);if(navigator.sendBeacon){navigator.sendBeacon('/api/seo/signal',new Blob([b],{type:'application/json'}));}else{fetch('/api/seo/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:b,keepalive:true}).catch(function(){});}}catch(e){}}
  send({event:'pageview',path:location.pathname,referrer:document.referrer||''});
  addEventListener('scroll',function(){var h=Math.max(1,document.documentElement.scrollHeight-innerHeight);var pct=Math.min(100,Math.round(scrollY/h*100));if(pct>m)m=pct;},{passive:true});
  addEventListener('pagehide',function(){send({event:'engagement',path:location.pathname,scrollPct:m,dwellSec:Math.round((Date.now()-s)/1000)});});
})();
</script>`;

function renderLayout({ title, description, canonicalPath, jsonLd, bodyHtml, ogType = 'article' }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:site_name" content="AccountHealthAppeals.com — E-commerce Solutions" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:image" content="${SITE_URL}/tulum-bg.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <style>${SSR_STYLES}</style>
</head>
<body>
  <div class="tulum-bg" aria-hidden="true"></div>
  <div class="tulum-veil" aria-hidden="true"></div>
  <header>
    <div class="wrap nav">
      <a href="/" class="brand">AccountHealthAppeals.com</a>
      <nav class="nav-links" aria-label="Primary">
        <a href="/services/amazon-section-3-reinstatement">Section 3</a>
        <a href="/services/amazon-account-health-appeal">Account Health</a>
        <a href="/services/amazon-brand-ungating">Ungating</a>
        <a href="/blog">Blog</a>
        <a href="/compare">Compare</a>
        <a href="/#workspace" class="nav-cta">Start Case</a>
      </nav>
    </div>
  </header>
  <main><div class="wrap">${bodyHtml}</div></main>
  <footer>
    <div class="wrap footer-flex">
      <div><strong>AccountHealthAppeals.com (E-commerce Solutions)</strong> · 27 Combined Years on Amazon · Email: <a href="mailto:support@accounthealthappeals.com">support@accounthealthappeals.com</a><br/>Independent E-Commerce Consultants · Not affiliated with Amazon.com, Inc.</div>
      <div style="display:flex;gap:14px;flex-wrap:wrap">
        <a href="/">Home</a>
        <a href="/blog">Blog</a>
        <a href="/compare">Compare</a>
        <a href="/sitemap.xml">Sitemap</a>
        <a href="/llms.txt">LLMs.txt</a>
      </div>
    </div>
  </footer>
  ${SSR_BEACON}
</body>
</html>`;
}

function renderDownloadsPage(itemIds, verifiedMode) {
  const uniqueFiles = [];
  itemIds.forEach(id => {
    const prod = DIGITAL_PRODUCTS[id];
    if (prod && Array.isArray(prod.files)) {
      prod.files.forEach(f => {
        if (!uniqueFiles.includes(f)) uniqueFiles.push(f);
      });
    }
  });
  const list = uniqueFiles.length ? uniqueFiles : Array.from(ALLOWED_PDFS);

  const bodyHtml = `
    <div class="card">
      <span class="eyebrow">${verifiedMode === 'stripe' ? 'Payment Verified · Instant Access' : 'Instant Playbook Access · Support via support@accounthealthappeals.com'}</span>
      <h1>Your Digital Kits Are Ready</h1>
      <p class="lead">Download your PDF playbooks below for immediate use across your Seller Central and storefront workflows.</p>
      <div style="display:grid;gap:12px">
        ${list.map(f => `
          <div style="padding:16px;border:1px solid var(--border);border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#fcfaf6">
            <div>
              <strong>${escapeHtml(f.replace(/_/g, ' ').replace('.pdf', ''))}</strong>
              <div style="font-size:.82rem;color:var(--muted)">PDF Playbook · Instant Download</div>
            </div>
            <a href="/api/download/${encodeURIComponent(f)}" class="btn btn-primary">Download PDF</a>
          </div>
        `).join('')}
      </div>
    </div>`;

  return renderLayout({
    title: 'Your Digital Downloads | AccountHealthAppeals.com',
    description: 'Instant download portal for AccountHealthAppeals.com PDF playbooks.',
    canonicalPath: '/downloads',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Digital Downloads' },
    bodyHtml,
    ogType: 'website'
  });
}

function renderServicePage(svc, allGuides) {
  const prod = DIGITAL_PRODUCTS[svc.relatedProductId] || DIGITAL_PRODUCTS['prod-poa'];
  const relatedGuides = allGuides.slice(0, 3);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: svc.title,
        description: svc.metaDescription,
        provider: { '@type': 'ProfessionalService', name: 'AccountHealthAppeals.com — E-commerce Solutions', url: SITE_URL, email: 'support@accounthealthappeals.com' },
        areaServed: 'US'
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: svc.title, item: `${SITE_URL}/services/${svc.slug}` }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: svc.faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Services &rsaquo; ${escapeHtml(svc.title)}</div>
    <span class="eyebrow">${escapeHtml(svc.eyebrow)}</span>
    <h1>${escapeHtml(svc.title)}</h1>
    <p class="lead">${escapeHtml(svc.summary)}</p>
    <div class="trust-bar"><strong>27 Combined Years on Amazon:</strong> We started selling books when Amazon first began. Direct operator-led execution with Lee Garr &amp; Team — Email <a href="mailto:support@accounthealthappeals.com"><strong>support@accounthealthappeals.com</strong></a> · Typical Turnaround: <strong>${escapeHtml(svc.turnaround)}</strong>.</div>
    <div class="card">
      <h2 style="margin-top:0">What’s Included (${escapeHtml(svc.priceRange)})</h2>
      <ol class="steps">
        ${svc.deliverables.map((d, i) => `<li><span class="step-num">${i + 1}</span><span>${escapeHtml(d)}</span></li>`).join('')}
      </ol>
    </div>
    <div class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">Two Ways to Start Today</div>
        <h3 style="color:#fff;font-size:1.35rem;margin:4px 0">Start a Specialist Case or Grab the DIY Kit ($${Math.round(prod.priceCents / 100)})</h3>
        <p>${escapeHtml(prod.desc)}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a href="/#workspace" class="btn btn-primary">Start Specialist Case</a>
        <a href="mailto:support@accounthealthappeals.com" class="btn btn-ghost">Email support@accounthealthappeals.com</a>
      </div>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Frequently Asked Questions</h2>
      ${svc.faqs.map(f => `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p style="margin-bottom:0">${escapeHtml(f.a)}</p></div>`).join('')}
    </div>
    <h2>Related Free Operator Guides</h2>
    <div class="grid">
      ${relatedGuides.map(g => `<a href="/guides/${encodeURIComponent(g.slug)}" class="card" style="margin-bottom:0;display:block"><h3>${escapeHtml(g.title)}</h3><p style="font-size:.88rem;color:var(--muted);margin-bottom:8px">${escapeHtml(g.summary.slice(0, 120))}...</p><strong style="font-size:.85rem">Read Guide &rarr;</strong></a>`).join('')}
    </div>`;

  return renderLayout({
    title: `${svc.title} | AccountHealthAppeals.com`,
    description: svc.metaDescription,
    canonicalPath: `/services/${svc.slug}`,
    jsonLd,
    bodyHtml
  });
}

function renderComparePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Amazon Account Health & Reinstatement Service Pricing Comparison (2026–2027)',
    url: `${SITE_URL}/compare`,
    description: 'Transparent side-by-side comparison of Amazon suspension appeal pricing, turnaround times, and service models.'
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Compare Services</div>
    <span class="eyebrow">2026–2027 Transparent Industry Benchmark</span>
    <h1>Amazon Reinstatement &amp; Account Health Service Pricing Compared</h1>
    <p class="lead">Most Amazon appeal agencies hide pricing behind sales calls or charge $2,500–$5,000 upfront. Here is how our 27-year operator-led platform compares against published competitor tiers.</p>
    <div style="overflow-x:auto;margin-bottom:24px">
      <div class="table-wrap"><table>
        <thead>
          <tr>
            <th>Provider</th>
            <th>Model</th>
            <th>Section 3 / Account Appeal</th>
            <th>ASIN / Ungating</th>
            <th>DIY Kits &amp; Free Tools</th>
          </tr>
        </thead>
        <tbody>
          <tr class="highlight-row">
            <td><strong>AccountHealthAppeals.com</strong></td>
            <td>Operator-Led (27 yrs on Amazon)</td>
            <td>$1,295 – $2,495 (transparent)</td>
            <td>$199/brand ungating · $495–$995 ASIN</td>
            <td>26 Free Guides + Calculators + $49–$79 PDF Kits</td>
          </tr>
        <tr>
          <td><strong>ecommerceChris</strong></td>
          <td>Ex-Amazon Investigators</td>
          <td>$5,000 Account Reinstatement ($1,500&ndash;$3,000/mo Protection)</td>
          <td>Custom quote (ASIN appeals)</td>
          <td>No DIY PDF kits or $199 ungating</td>
        </tr>
        <tr>
          <td><strong>AMZDUDES</strong></td>
          <td>Account Health Agency</td>
          <td>$2,000+ Policy/IP; $3,000&ndash;$5,000+ Section 3</td>
          <td>~$1,000 per listing/performance case</td>
          <td>No DIY PDF kits or flat $199 ungating</td>
        </tr>
          <tr>
            <td>eGrowth Partners</td>
            <td>Appeal Agency</td>
            <td>$2,750 standard / $5,000 (24h)</td>
            <td>$1,500 ASIN appeal</td>
            <td>None published</td>
          </tr>
          <tr>
            <td>AMZ Sellers Attorney</td>
            <td>Law Firm</td>
            <td>$1,500 flat / $2,300 (IP/linked)</td>
            <td>Custom legal quote</td>
            <td>Glossary / Blog</td>
          </tr>
          <tr>
            <td>My Amazon Guy</td>
            <td>Large Agency</td>
            <td>$1,000 (ODR) / $2,000 (Section 3/IP)</td>
            <td>Retainer / hourly</td>
            <td>YouTube / SOPs</td>
          </tr>
          <tr>
            <td>Riverbend Consulting</td>
            <td>Consultancy + Pro</td>
            <td>Custom quote (4-day / 1-day rapid)</td>
            <td>Pro from $99/mo + custom</td>
            <td>Blog / Office Hours</td>
          </tr>
          <tr>
            <td>Seller Candy / Scaledon</td>
            <td>Managed Agency</td>
            <td>Starts at $750+ / Custom quote</td>
            <td>Retainer bundles</td>
            <td>Free audit call</td>
          </tr>
        </tbody>
      </table></div>
    </div>
    <div class="cta-box">
      <div style="max-width:560px">
        <h3 style="color:#fff;font-size:1.3rem;margin-bottom:6px">Ready for calm, direct help from real Amazon operators?</h3>
        <p>Start with our free calculators, grab a $49–$79 DIY kit, or talk directly with Lee Garr &amp; Team.</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a href="/#workspace" class="btn btn-primary">Open Interactive Triage</a>
        <a href="/blog/amazon-reinstatement-service-pricing-comparison-2026" class="btn btn-ghost">Read Full Breakdown</a>
      </div>
    </div>`;

  return renderLayout({
    title: 'Amazon Reinstatement Service Pricing Comparison (2026–2027) | AccountHealthAppeals.com',
    description: 'Compare published Amazon suspension appeal pricing across AccountHealthAppeals.com, eGrowth Partners, Riverbend Consulting, AMZ Sellers Attorney, and My Amazon Guy.',
    canonicalPath: '/compare',
    jsonLd,
    bodyHtml
  });
}

function renderBlogIndex(posts) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'AccountHealthAppeals.com Operator Blog',
    url: `${SITE_URL}/blog`,
    description: 'Deep-dive playbooks on Amazon Section 3 reinstatement, Account Health Rating (AHR), 180-day IP defense, brand ungating, and e-commerce SEO.'
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Blog</div>
    <span class="eyebrow">Operator Playbooks &amp; Enforcement Intelligence</span>
    <h1>Amazon Account Health, Section 3 &amp; E-Commerce SEO Blog</h1>
    <p class="lead">Field-tested guides written by marketplace operators with 27 combined years on Amazon—covering Section 3 appeals, video verification, 180-day IP tripwires, and transparent service comparisons.</p>
    <div class="grid">
      ${posts.map(p => `
        <article class="card" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <span class="eyebrow">${escapeHtml(p.category)}</span>
            <h2 style="margin-top:4px;font-size:1.22rem"><a href="/blog/${encodeURIComponent(p.slug)}" style="color:var(--canopy)">${escapeHtml(p.title)}</a></h2>
            <p style="font-size:.9rem;color:var(--muted)">${escapeHtml(p.excerpt)}</p>
          </div>
          <div style="font-size:.82rem;color:var(--muted);border-top:1px solid #ece3d5;padding-top:10px;display:flex;justify-content:space-between">
            <span>${escapeHtml(p.publishedAt)} · ${escapeHtml(p.readTime)}</span>
            <a href="/blog/${encodeURIComponent(p.slug)}"><strong>Read Article &rarr;</strong></a>
          </div>
        </article>
      `).join('')}
    </div>`;

  return renderLayout({
    title: 'Amazon Account Health & Section 3 Appeal Blog | AccountHealthAppeals.com',
    description: 'In-depth Amazon reinstatement, Account Health Rating (AHR), brand ungating, and e-commerce SEO articles from 27-year Amazon operators.',
    canonicalPath: '/blog',
    jsonLd,
    bodyHtml
  });
}

function renderBlogPost(post, allPosts) {
  const prod = DIGITAL_PRODUCTS[post.relatedProductId] || DIGITAL_PRODUCTS['prod-poa'];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: post.title,
        description: post.metaDescription,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        author: { '@type': 'Organization', name: post.author },
        publisher: { '@type': 'Organization', name: 'AccountHealthAppeals.com — E-commerce Solutions', url: SITE_URL },
        mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE_URL}/blog/${post.slug}` }
        ]
      },
      ...(post.faqs && post.faqs.length ? [{
        '@type': 'FAQPage',
        mainEntity: post.faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }] : [])
    ]
  };

  const related = allPosts.filter(p => p.slug !== post.slug).slice(0, 2);
  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; <a href="/blog">Blog</a> &rsaquo; ${escapeHtml(post.category)}</div>
    <span class="eyebrow">${escapeHtml(post.category)} · ${escapeHtml(post.readTime)}</span>
    <h1>${escapeHtml(post.title)}</h1>
    <div class="trust-bar">By <strong>${escapeHtml(post.author)}</strong> · Updated ${escapeHtml(post.updatedAt || post.publishedAt)} · Need urgent help? <a href="/services/${escapeHtml(post.relatedServiceSlug || 'amazon-section-3-reinstatement')}">View Service Details</a> or email <a href="mailto:support@accounthealthappeals.com">support@accounthealthappeals.com</a>.</div>
    <article class="card">
      <p class="lead" style="margin-bottom:18px">${escapeHtml(post.excerpt)}</p>
      ${(post.sections || []).map(sec => `
        <h2>${escapeHtml(sec.heading)}</h2>
        ${(sec.paragraphs || []).map(par => `<p>${escapeHtml(par)}</p>`).join('')}
        ${sec.bullets && sec.bullets.length ? `<ul style="padding-left:20px;margin:0 0 16px;display:grid;gap:8px">${sec.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
      `).join('')}
    </article>
    ${post.faqs && post.faqs.length ? `
    <div class="card">
      <h2 style="margin-top:0">Frequently Asked Questions</h2>
      ${post.faqs.map(f => `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p style="margin-bottom:0">${escapeHtml(f.a)}</p></div>`).join('')}
    </div>` : ''}
    <div class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">Recommended Next Step</div>
        <h3 style="color:#fff;font-size:1.3rem;margin:4px 0">${escapeHtml(prod.name)} — $${Math.round(prod.priceCents / 100)}${prod.mode === 'subscription' ? '/mo' : ''}</h3>
        <p>${escapeHtml(prod.desc)}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a href="/services/${escapeHtml(post.relatedServiceSlug || 'amazon-section-3-reinstatement')}" class="btn btn-primary">Hire Specialist</a>
        <a href="/#workspace" class="btn btn-ghost">Get DIY Kit</a>
      </div>
    </div>
    ${related.length ? `<h2>More Operator Playbooks</h2><div class="grid">${related.map(r => `<a href="/blog/${encodeURIComponent(r.slug)}" class="card" style="margin-bottom:0;display:block"><h3>${escapeHtml(r.title)}</h3><p style="font-size:.88rem;color:var(--muted);margin-bottom:8px">${escapeHtml(r.excerpt.slice(0, 120))}...</p><strong style="font-size:.85rem">Read Article &rarr;</strong></a>`).join('')}</div>` : ''}`;

  return renderLayout({
    title: `${post.title} | AccountHealthAppeals.com`,
    description: post.metaDescription,
    canonicalPath: `/blog/${post.slug}`,
    jsonLd,
    bodyHtml
  });
}

function renderGuidePage(guide, allGuides) {
  const prod = DIGITAL_PRODUCTS[guide.relatedProductId] || DIGITAL_PRODUCTS['prod-poa'];
  const canonicalPath = `/guides/${encodeURIComponent(guide.slug)}`;
  const related = allGuides.filter(g => g.slug !== guide.slug && g.category === guide.category).slice(0, 3);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: guide.title,
        description: guide.summary,
        step: (guide.steps || []).map((text, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          text
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: guide.category, item: `${SITE_URL}/#workspace` },
          { '@type': 'ListItem', position: 3, name: guide.title, item: `${SITE_URL}${canonicalPath}` }
        ]
      }
    ]
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; <a href="/#workspace">Seller Guides</a> &rsaquo; ${escapeHtml(guide.category)}</div>
    <span class="eyebrow">${escapeHtml(guide.category)}</span>
    <h1>${escapeHtml(guide.title)}</h1>
    <p class="lead">${escapeHtml(guide.summary)}</p>
    <div class="trust-bar"><strong>Operator-Verified Playbook:</strong> Written by E-commerce Solutions (27 combined years on Amazon). Need hands-on help? <a href="/services/amazon-section-3-reinstatement">Section 3 Appeals</a> · <a href="/services/amazon-account-health-appeal">Account Health</a> · <a href="/services/amazon-brand-ungating">Brand Ungating ($199)</a>.</div>
    <section class="card">
      <h2 style="margin-top:0">Step-by-Step Resolution Checklist</h2>
      <ol class="steps">
        ${(guide.steps || []).map((step, i) => `<li><span class="step-num">${i + 1}</span><span>${escapeHtml(step)}</span></li>`).join('')}
      </ol>
    </section>
    <section class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">Recommended Digital Kit</div>
        <h3 style="color:#fff;font-size:1.3rem;margin:4px 0">${escapeHtml(prod.name)} — $${Math.round(prod.priceCents / 100)}${prod.mode === 'subscription' ? '/mo' : ''}</h3>
        <p>${escapeHtml(prod.desc)}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button id="buyNowBtn" type="button" class="btn btn-primary">Buy Digital Kit</button>
        <a href="/#workspace" class="btn btn-ghost">Hire Specialist</a>
      </div>
    </section>
    ${related.length ? `
    <h2>Related ${escapeHtml(guide.category)} Guides</h2>
    <div class="grid">
      ${related.map(r => `<a href="/guides/${encodeURIComponent(r.slug)}" class="card" style="margin-bottom:0;display:block"><h3>${escapeHtml(r.title)}</h3><strong style="font-size:.85rem">Read Guide &rarr;</strong></a>`).join('')}
    </div>` : ''}
    <script>
      document.getElementById('buyNowBtn').addEventListener('click', async () => {
        const btn = document.getElementById('buyNowBtn');
        btn.disabled = true;
        btn.textContent = 'Starting checkout...';
        try {
          const res = await fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: [{ id: '${prod.id}', qty: 1 }] })
          });
          const data = await res.json();
          if (data.url) window.location.href = data.url;
          else if (data.downloadUrl) window.location.href = data.downloadUrl;
          else { btn.disabled = false; btn.textContent = 'Buy Digital Kit'; }
        } catch {
          btn.disabled = false;
          btn.textContent = 'Buy Digital Kit';
        }
      });
    </script>`;

  return renderLayout({
    title: `${guide.title} | AccountHealthAppeals.com`,
    description: guide.summary,
    canonicalPath,
    jsonLd,
    bodyHtml
  });
}

async function createStripeCheckoutSession(items) {
  const params = new URLSearchParams();
  const hasSub = items.some(i => DIGITAL_PRODUCTS[i.id]?.mode === 'subscription');
  const itemIds = items.map(i => i.id).join(',');
  params.append('mode', hasSub ? 'subscription' : 'payment');
  params.append('success_url', `${SITE_URL}/downloads?session_id={CHECKOUT_SESSION_ID}&items=${encodeURIComponent(itemIds)}`);
  params.append('cancel_url', `${SITE_URL}/?checkout=canceled`);
  params.append('allow_promotion_codes', 'true');
  params.append('billing_address_collection', 'auto');

  items.forEach((item, idx) => {
    const prod = DIGITAL_PRODUCTS[item.id];
    if (!prod) return;
    params.append(`line_items[${idx}][price_data][currency]`, 'usd');
    params.append(`line_items[${idx}][price_data][product_data][name]`, prod.name);
    params.append(`line_items[${idx}][price_data][product_data][description]`, prod.desc);
    params.append(`line_items[${idx}][price_data][unit_amount]`, String(prod.priceCents));
    if (prod.mode === 'subscription') {
      params.append(`line_items[${idx}][price_data][recurring][interval]`, 'month');
    }
    params.append(`line_items[${idx}][quantity]`, String(Math.max(1, Number(item.qty) || 1)));
  });

  const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${STRIPE_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: params.toString()
  });

  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error?.message || 'Stripe checkout creation failed');
  return data;
}

const server = http.createServer(async (req, res) => {
  const hostHeader = (req.headers.host || '').toLowerCase();
  // 301 canonical host redirect for www or singular domain in production
  const cleanHost = hostHeader.split(':')[0];
  if (
    cleanHost === 'www.accounthealthappeals.com' ||
    cleanHost === 'accounthealthappeal.com' ||
    cleanHost === 'www.accounthealthappeal.com'
  ) {
    res.writeHead(301, { Location: `${SITE_URL}${req.url}` });
    return res.end();
  }

  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/api/payment-methods' && req.method === 'GET') {
    return sendJson(res, 200, {
      stripeConfigured: Boolean(STRIPE_KEY),
      paypalConfigured: Boolean(PAYPAL_ME_URL),
      paypalMeUrl: PAYPAL_ME_URL || null,
      methods: ['Credit / Debit Card', 'Apple Pay', 'Google Pay', 'PayPal', 'Zelle / Venmo']
    });
  }

  if ((pathname === '/api/health' || pathname === '/health') && (req.method === 'GET' || req.method === 'HEAD')) {
    if (req.method === 'HEAD') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end();
    }
    return sendJson(res, 200, {
      status: 'ok',
      brand: 'AccountHealthAppeals.com — E-commerce Solutions',
      canonicalSiteUrl: SITE_URL,
      stripeConfigured: Boolean(STRIPE_KEY),
      paypalConfigured: Boolean(PAYPAL_ME_URL),
      guidesCount: readJson(GUIDES_FILE, []).length,
      blogPostsCount: readJson(BLOG_FILE, []).length,
      servicePagesCount: Object.keys(SERVICE_PAGES).length,
      downloadsBundled: ALLOWED_PDFS.size
    });
  }

  if (pathname === '/robots.txt' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end([
      'User-agent: *',
      'Allow: /',
      'Disallow: /downloads',
      'Disallow: /api/',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      `Sitemap: ${SITE_URL}/sitemap.xml`,
      `# AI Search Index: ${SITE_URL}/llms.txt`
    ].join('\n') + '\n');
  }

  if (pathname === '/llms.txt' && req.method === 'GET') {
    const guides = readJson(GUIDES_FILE, []);
    const posts = readJson(BLOG_FILE, []);
    const lines = [
      '# AccountHealthAppeals.com — E-commerce Solutions',
      '> Operator-led Amazon account health appeals, Section 3 reinstatement, brand ungating ($199/brand), ASIN suppression recovery, and e-commerce storefront SEO. 27 combined years on Amazon.',
      '',
      '## Commercial Service Pages',
      ...Object.values(SERVICE_PAGES).map(s => `- [${s.title}](${SITE_URL}/services/${s.slug}): ${s.priceRange} (${s.turnaround})`),
      `- [Transparent Competitor Pricing Comparison](${SITE_URL}/compare)`,
      '',
      '## Featured Operator Blog Articles',
      ...posts.map(p => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.excerpt}`),
      '',
      '## Free Seller Central & E-Commerce Guides',
      ...guides.map(g => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.summary}`)
    ];
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(lines.join('\n') + '\n');
  }

  if (pathname === '/sitemap.xml' && req.method === 'GET') {
    const guides = readJson(GUIDES_FILE, []);
    const posts = readJson(BLOG_FILE, []);
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      `<url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      `<url><loc>${SITE_URL}/compare</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${SITE_URL}/blog</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      ...Object.keys(SERVICE_PAGES).map(s => `<url><loc>${SITE_URL}/services/${s}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.95</priority></url>`),
      ...posts.map(p => `<url><loc>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</loc><lastmod>${p.updatedAt || today}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>`),
      ...guides.map(g => `<url><loc>${SITE_URL}/guides/${encodeURIComponent(g.slug)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`)
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(xml);
  }

  if (pathname === '/rss.xml' && req.method === 'GET') {
    const posts = readJson(BLOG_FILE, []);
    const items = posts.map(p => `
      <item>
        <title>${escapeHtml(p.title)}</title>
        <link>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</link>
        <guid>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</guid>
        <description>${escapeHtml(p.excerpt)}</description>
      </item>`).join('');
    const rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>AccountHealthAppeals.com Blog</title><link>${SITE_URL}/blog</link><description>Amazon Account Health, Section 3 Appeals &amp; E-Commerce SEO Playbooks</description>${items}</channel></rss>`;
    res.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(rss);
  }

  if (pathname === '/compare' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderComparePage());
  }

  if (pathname.startsWith('/services/') && req.method === 'GET') {
    const slug = decodeURIComponent(pathname.replace(/^\/services\//, '').replace(/\/$/, ''));
    const svc = SERVICE_PAGES[slug];
    if (!svc) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<h1>Service not found</h1><p><a href="/">Return to AccountHealthAppeals.com</a></p>');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderServicePage(svc, readJson(GUIDES_FILE, [])));
  }

  if ((pathname === '/blog' || pathname === '/blog/') && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderBlogIndex(readJson(BLOG_FILE, [])));
  }

  if (pathname.startsWith('/blog/') && req.method === 'GET') {
    const slug = decodeURIComponent(pathname.replace(/^\/blog\//, '').replace(/\/$/, ''));
    const posts = readJson(BLOG_FILE, []);
    const post = posts.find(p => p.slug === slug);
    if (!post) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<h1>Article not found</h1><p><a href="/blog">Return to Blog</a></p>');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderBlogPost(post, posts));
  }

  if (pathname.startsWith('/guides/') && req.method === 'GET') {
    const slug = decodeURIComponent(pathname.replace(/^\/guides\//, '').replace(/\/$/, ''));
    const guides = readJson(GUIDES_FILE, []);
    const guide = guides.find(g => g.slug === slug);
    if (!guide) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<h1>Guide not found</h1><p><a href="/">Return to AccountHealthAppeals.com</a></p>');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderGuidePage(guide, guides));
  }

  if (pathname === '/api/seo/signal' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const out = seoEngine.recordSignal(body);
      return sendJson(res, 200, out);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/seo/scorecard' && req.method === 'GET') {
    const guides = readJson(GUIDES_FILE, []);
    const posts = readJson(BLOG_FILE, []);
    return sendJson(res, 200, seoEngine.getScorecard(guides, posts, Object.keys(SERVICE_PAGES)));
  }

  if (pathname === '/api/blog' && req.method === 'GET') {
    return sendJson(res, 200, { posts: readJson(BLOG_FILE, []) });
  }

  if (pathname === '/api/blog' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const title = String(body.title || '').trim();
      const excerpt = String(body.excerpt || '').trim();
      if (!title || !excerpt) return sendJson(res, 400, { error: 'Title and excerpt are required.' });
      const slug = String(body.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      const posts = readJson(BLOG_FILE, []);
      const newPost = {
        id: 'blog-' + Date.now(),
        slug,
        title,
        metaDescription: String(body.metaDescription || excerpt).slice(0, 160),
        category: String(body.category || 'Amazon Account Health'),
        publishedAt: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString().slice(0, 10),
        readTime: String(body.readTime || '6 min read'),
        author: 'Lee Garr & Team — 27 Combined Years on Amazon',
        relatedServiceSlug: String(body.relatedServiceSlug || 'amazon-section-3-reinstatement'),
        relatedProductId: DIGITAL_PRODUCTS[body.relatedProductId] ? body.relatedProductId : 'prod-poa',
        excerpt,
        sections: Array.isArray(body.sections) ? body.sections : [],
        faqs: Array.isArray(body.faqs) ? body.faqs : []
      };
      posts.unshift(newPost);
      writeJson(BLOG_FILE, posts);
      return sendJson(res, 201, { post: newPost });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/downloads' && req.method === 'GET') {
    const itemsParam = urlObj.searchParams.get('items') || '';
    const itemIds = itemsParam.split(',').map(s => s.trim()).filter(Boolean);
    const sessionId = urlObj.searchParams.get('session_id') || '';
    let verifiedMode = 'preview';
    if (STRIPE_KEY && sessionId) {
      try {
        const sResp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
          headers: { Authorization: `Bearer ${STRIPE_KEY}` }
        });
        const sData = await sResp.json();
        if (sResp.ok && (sData.payment_status === 'paid' || sData.status === 'complete')) {
          verifiedMode = 'stripe';
        }
      } catch {}
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' });
    return res.end(renderDownloadsPage(itemIds, verifiedMode));
  }

  if (pathname.startsWith('/api/download/') && req.method === 'GET') {
    const filename = path.basename(decodeURIComponent(pathname.replace(/^\/api\/download\//, '')));
    if (!ALLOWED_PDFS.has(filename)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('File not found');
    }
    const fullPath = path.join(DOWNLOADS_DIR, filename);
    if (!fs.existsSync(fullPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('File missing');
    }
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`
    });
    return fs.createReadStream(fullPath).pipe(res);
  }

  if (pathname === '/api/guides' && req.method === 'GET') {
    return sendJson(res, 200, { guides: readJson(GUIDES_FILE, []) });
  }

  if (pathname === '/api/guides' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const title = String(body.title || '').trim();
      const summary = String(body.summary || '').trim();
      const category = String(body.category || 'Amazon Account Health').trim();
      const relatedProductId = DIGITAL_PRODUCTS[body.relatedProductId] ? body.relatedProductId : 'prod-poa';
      if (!title || !summary) return sendJson(res, 400, { error: 'Title and summary are required.' });

      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('guide-' + Date.now());
      const guides = readJson(GUIDES_FILE, []);
      const newGuide = {
        id: 'guide-' + Date.now(),
        slug,
        category,
        title,
        summary,
        steps: Array.isArray(body.steps) && body.steps.length ? body.steps : [
          'Audit the root trigger and collect timestamped screenshots or compliance notices.',
          'Verify all supporting invoices, SKUs, and entity details match verbatim.',
          'Deploy the recommended template or escalate directly to a specialist if urgent.'
        ],
        relatedProductId,
        isCustom: true
      };
      guides.unshift(newGuide);
      writeJson(GUIDES_FILE, guides);
      return sendJson(res, 201, { guide: newGuide });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/leads' && req.method === 'GET') {
    return sendJson(res, 200, { leads: readJson(LEADS_FILE, []) });
  }

  if ((pathname === '/api/leads' || pathname === '/api/intake') && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const leads = readJson(LEADS_FILE, []);
      const name = String(body.name || body.sellerName || '').trim();
      const email = String(body.email || body.sellerEmail || '').trim();
      const pillar = String(body.pillar || body.marketplace || body.type || 'Amazon Seller Central').trim();
      const detail = String(body.detail || body.violationType || body.title || 'General Consultation').trim();
      const notes = String(body.notes || body.performanceNotice || '').trim();
      const lead = {
        id: 'AHA-' + Date.now(),
        name: name || 'Seller Inquiry',
        email,
        pillar,
        type: String(body.type || pillar || 'Inquiry'),
        title: String(body.title || detail || 'New Lead'),
        detail,
        notes,
        status: String(body.status || 'New'),
        createdAt: new Date().toISOString(),
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      };
      leads.unshift(lead);
      writeJson(LEADS_FILE, leads);
      return sendJson(res, 201, { status: 'success', caseId: lead.id, lead });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith('/api/leads/') && req.method === 'DELETE') {
    const id = decodeURIComponent(pathname.replace(/^\/api\/leads\//, ''));
    const leads = readJson(LEADS_FILE, []).filter(l => l.id !== id);
    writeJson(LEADS_FILE, leads);
    return sendJson(res, 200, { deleted: id });
  }

  if (pathname === '/api/checkout' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const items = Array.isArray(body.items) ? body.items.filter(i => DIGITAL_PRODUCTS[i.id]) : [];
      if (!items.length) return sendJson(res, 400, { error: 'No valid digital products in cart.' });

      const totalCents = items.reduce((sum, i) => sum + DIGITAL_PRODUCTS[i.id].priceCents * Math.max(1, Number(i.qty) || 1), 0);

      if (STRIPE_KEY) {
        const session = await createStripeCheckoutSession(items);
        return sendJson(res, 200, { mode: 'stripe', url: session.url, id: session.id });
      }

      const leads = readJson(LEADS_FILE, []);
      leads.unshift({
        id: 'order-' + Date.now(),
        type: 'Digital Order (Preview)',
        title: `${items.length} digital item(s) · $${Math.round(totalCents / 100)}`,
        detail: items.map(i => DIGITAL_PRODUCTS[i.id].name).join(', '),
        status: 'Preview',
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      });
      writeJson(LEADS_FILE, leads);
      return sendJson(res, 200, {
        mode: 'preview',
        downloadUrl: `/downloads?preview=1&items=${encodeURIComponent(items.map(i => i.id).join(','))}`,
        message: 'Order logged in preview mode. Opening your instant PDF downloads...'
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (pathname === '/tulum-bg.jpg' && (req.method === 'GET' || req.method === 'HEAD')) {
    const imgPath = path.join(PUBLIC_DIR, 'tulum-bg.jpg');
    if (fs.existsSync(imgPath)) {
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=604800' });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(imgPath).pipe(res);
    }
    res.writeHead(404);
    return res.end('Not found');
  }

  if ((pathname === '/favicon.svg' || pathname === '/favicon.ico') && (req.method === 'GET' || req.method === 'HEAD')) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#19b3b1"/><stop offset="100%" stop-color="#0d5c54"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M12 42c6-4 12-4 18 0s12 4 18 0 6-3 8-2" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M32 32c0-10 8-17 18-18-1 10-8 18-18 18z" fill="#fff" opacity=".95"/><path d="M32 32c0-8-6-13-14-14 1 8 6 14 14 14z" fill="#d7fbf7" opacity=".9"/></svg>';
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=604800' });
    return res.end(req.method === 'HEAD' ? '' : svg);
  }

  if (pathname === '/' || pathname === '/index.html') {
    const indexFile = path.join(PUBLIC_DIR, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
    if (req.method === 'HEAD') return res.end();
    return res.end(fs.readFileSync(indexFile, 'utf8'));
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`AccountHealthAppeals.com server listening on port ${PORT}`);
});
