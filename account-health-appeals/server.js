const http = require('http');
const fs = require('fs');
const path = require('path');
const seoEngine = require('./seo-engine');
const growthEngine = require('./growth-engine');

const zlib = require('zlib');
const pages = require('./pages');
const crypto = require('crypto');
const PORT = Number(process.env.PORT) || 3000;
const SITE_URL = (process.env.SITE_URL || 'https://accounthealthappeals.com').replace(/\/$/, '');
const CANONICAL_HOST = new URL(SITE_URL).host;
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const PAYPAL_ME_URL = (process.env.PAYPAL_ME_URL || '').replace(/\/$/, '');
const BRAND_NAME = 'Account Health Appeals';
const BRAND_TAGLINE = 'E-Commerce Solutions';
const BRAND_NAVY = '#01265a';
const X_URL = 'https://x.com/AcctHealthApp';
const SUPPORT_EMAIL = 'help@accounthealthappeals.com';
const HOURS_LINE = 'We reply the same business day, usually within a few hours (8 AM–8 PM ET)';
const QUOTE_CTA = 'Don\u2019t want to be treated like another brick in the wall? Send us your issue and get your own custom quote.';

function fitMeta(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const window = s.slice(0, max - 1);
  const sentence = Math.max(window.lastIndexOf('. '), window.lastIndexOf('! '), window.lastIndexOf('? '));
  if (sentence >= Math.floor(max * 0.45)) return window.slice(0, sentence + 1).trim();
  const sp = window.lastIndexOf(' ');
  const cut = sp > Math.floor(max * 0.55) ? window.slice(0, sp) : window;
  return cut.replace(/[\s,;:–—-]+$/u, '') + '...';
}

function pageTitle(raw) {
  const suffix = ' | ' + BRAND_NAME;
  const base = String(raw || '')
    .replace(/\s*\|\s*Account\s*Health\s*Appeals(\.com)?\s*$/i, '')
    .replace(/\s*\|\s*AccountHealthAppeals(\.com)?\s*$/i, '')
    .trim();
  if ((base + suffix).length <= 65) return base + suffix;
  return fitMeta(base, 65 - suffix.length) + suffix;
}

const DATA_DIR = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const GUIDES_FILE = path.join(DATA_DIR, 'guides.json');
const BLOG_FILE = path.join(DATA_DIR, 'blog.json');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');

const ALLOWED_PDFS = new Set([
  'Amazon_Reinstatement_POA_Kit.pdf',
  'Brand_Ungating_Verification_Pack.pdf',
  'Store_SEO_Launch_Blueprint.pdf',
  'Amazon_Seller_MCP_Starter_Kit.zip'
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
  'svc-ungating': {
    id: 'svc-ungating',
    name: 'Amazon Brand & Category Ungating (1 Brand)',
    priceCents: 19900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Invoice compliance audit, LOA structure, and Seller Central ungating packet for one brand (24-48 hr turnaround).',
    files: []
  },
  'svc-starter': {
    id: 'svc-starter',
    name: 'Rescue Starter: Custom Plan of Action (1 revision)',
    priceCents: 24900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Root-cause review of your notice, an operator-written Plan of Action, evidence checklist, one Revision Round after Amazon replies, 30 days of follow-up help, plus our POA Kit PDF. First draft typically within 24–48 hours after Intake Confirmation.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-plus': {
    id: 'svc-plus',
    name: 'Rescue Plus: Plan of Action + 365-Day Invoice Audit',
    priceCents: 54900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Everything in Starter, plus a 365-day invoice and supply-chain audit, one Revision Round after Amazon replies, and 30 days of follow-up help. First draft typically within 24–48 hours after Intake Confirmation.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-section3': {
    id: 'svc-section3',
    name: 'Full Rescue: Section 3 / Complex Case',
    priceCents: 99900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Everything in Plus, plus video-verification prep, related-account and funds-hold handling, one Revision Round, and 30 days of follow-up help. First draft typically within 24–48 hours after Intake Confirmation.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-expedited': {
    id: 'svc-expedited',
    name: 'Emergency Rescue: Full Rescue with Same-Day Start',
    priceCents: 129900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Everything in Full Rescue, with a same-day start and a first draft typically the same day, two Revision Rounds, and 30 days of follow-up help.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-asin': {
    id: 'svc-asin',
    name: 'ASIN Suppression & Buy Box Recovery',
    priceCents: 54900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Root-cause catalog audit, documentation review and a custom fix-and-appeal submission for suppressed or removed ASINs.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-ahr': {
    id: 'svc-ahr',
    name: 'Account Health & 180-Day IP Defense',
    priceCents: 54900,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Chain-of-custody invoice audit, Account Health violation defense and a custom Plan of Action for IP and authenticity complaints.',
    files: ['Amazon_Reinstatement_POA_Kit.pdf']
  },
  'svc-store-build': {
    id: 'svc-store-build',
    name: 'Store Design & Conversion Build (Shopify / Squarespace / Custom)',
    priceCents: 195000,
    mode: 'payment',
    billing: 'One-time',
    desc: 'Storefront design, technical SEO schema, mobile UX and express checkout setup.',
    files: []
  },
  'sub-ai-pro': {
    id: 'sub-ai-pro',
    name: 'Amazon AI Command Center Pro',
    priceCents: 14900,
    mode: 'subscription',
    billing: '/month',
    desc: 'Self-hosted Amazon Seller MCP Starter Kit (SP-API + Amazon Ads), monthly updated Pro AI skills for ChatGPT, Claude & Gemini, live 1-on-1 setup call, weekly operator Q&A, priority Account Health desk support, and the DIY POA Kit. Cancel anytime. Refund requests are handled case by case, in good faith.',
    files: [
      'Amazon_Seller_MCP_Starter_Kit.zip',
      'Amazon_Reinstatement_POA_Kit.pdf'
    ]
  }
};

const SERVICE_PAGES = {
  'amazon-section-3-reinstatement': {
    slug: 'amazon-section-3-reinstatement',
    title: 'Section 3 Appeal Service',
    metaDescription: 'Operator-led Section 3 appeal help: root-cause review, invoice audit, a custom Plan of Action, and video verification prep. Plans from $249 to $1,299.',
    eyebrow: 'Amazon Section 3 Specialists • Plans $249, $549, $999, and Emergency $1,299',
    priceRange: '$249 – $1,299',
    turnaround: 'Typically 24–48 hours for the first draft',
    relatedProductId: 'prod-poa',
    summary: 'Calm, forensic Section 3 reinstatement led by veteran Amazon operators with 27 combined years on the platform—with the price of every tier shown up front.',
    deliverables: [
      'Line-by-line Performance Notification & Account Health forensic root-cause audit (identifying which of the 6 Section 3 triggers fired)',
      'Complete 365-day supplier invoice, bank statement, EIN, and utility-bill character-match verification before anything is uploaded',
      'Custom, 1–2 page reviewer-ready Plan of Action (Root Cause, Completed Corrective Actions, Systemic Preventive Controls)',
      '1-on-1 Live Virtual Video Verification Interview prep & document-staging checklist so you pass on-camera review',
      'Follow-up response handling through Amazon review cycles—no generic templates, no hidden hourly billing'
    ],
    faqs: [
      { q: 'How does your pricing compare to eGrowth Partners or Amazon law firms?', a: 'Published prices for account reinstatement range from about $250 for a document-only service to $2,750–$5,000 at some agencies. Our operator-led plans start at $249 (Starter), $549 (Plus) and $999 (Full Rescue), with an Emergency tier at $1,299, and DIY sellers can start with our $69 POA Kit. No provider can guarantee reinstatement.' },
      { q: 'Can you help if my funds are frozen after a Section 3 deactivation?', a: 'Yes. We align your identity, banking, and supply-chain documentation for both primary reinstatement and the 90-day funds disbursement verification interview.' }
    ]
  },
  'amazon-account-health-appeal': {
    slug: 'amazon-account-health-appeal',
    title: 'Account Health & IP Defense',
    metaDescription: 'Account Health and IP appeal help before a complaint stacks up. Account Health & IP is $549. Rescue plans run from $249 to $1,299.',
    eyebrow: 'Account Health Rating (AHR) & IP Defense • $549',
    priceRange: '$549',
    turnaround: 'Typically 24–48 hours for the first draft',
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
    title: 'Brand & Category Ungating',
    metaDescription: 'Invoice and documentation help for gated brands and restricted categories on Amazon. Ungating is $199 per brand.',
    eyebrow: 'Brand & Category Ungating • $199 per brand',
    priceRange: '$199 per brand',
    turnaround: 'Typically 24–48 hours for the first draft',
    relatedProductId: 'svc-ungating',
    summary: 'Stop burning distributor invoices on auto-rejections. We audit your supplier chain, invoice formatting, quantity thresholds, and Seller Central entity alignment before submission.',
    deliverables: [
      'Pre-submission distributor & invoice audit (180-day freshness, 10+ unit verification, exact Seller Central address/entity match)',
      'Letter of Authorization (LOA) & CPC/TIC product safety documentation checklist for Toys, Grocery, Topicals, and Apparel',
      'Resolution for stubborn catalog blocks including Error 5665, Error 5461, Error 8541, and Error 8572',
      'Direct Seller Central application submission guidance and follow-up troubleshooting'
    ],
    faqs: [
      { q: 'Do you sell fake invoices or guarantee brand approval?', a: 'Never. We strictly work with 100% genuine, unaltered invoices from legitimate wholesalers and authorized distributors—and we verify every detail before you submit so you do not trigger a forged-document flag.' },
      { q: 'What if I want to ungate multiple brands?', a: 'Ungating is $199 per brand. Tell us how many brands you need and we confirm the total before any work starts. For a different scope, send your issue and ask for a custom quote.' }
    ]
  },
  'amazon-asin-suppression-recovery': {
    slug: 'amazon-asin-suppression-recovery',
    title: 'ASIN & Buy Box Recovery',
    metaDescription: 'Operator-led help for suppressed listings, lost Buy Box, and broken variations. ASIN and Buy Box recovery is $549.',
    eyebrow: 'ASIN & Buy Box Recovery • $549',
    priceRange: '$549',
    turnaround: 'Typically 24–48 hours for the first draft',
    relatedProductId: 'svc-asin',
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



const ALERT_TO = process.env.ALERT_TO_EMAIL || 'lunabeargear@gmail.com';
const RESEND_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM = process.env.RESEND_FROM || 'Account Health Appeals <onboarding@resend.dev>';
function oneLine(v, n) { return String(v || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n); }
async function sendLeadAlert(lead) {
  if (!RESEND_KEY) return;
  try {
    const text = [
      'New Account Health Appeals lead',
      '',
      'Name: ' + oneLine(lead.name, 120),
      'Email: ' + oneLine(lead.email, 160),
      'Type: ' + oneLine(lead.tag, 20),
      'Issue: ' + oneLine(lead.pillar, 160),
      'Case: ' + oneLine(lead.detail, 200),
      'Received: ' + lead.createdAt,
      'Source: ' + oneLine(lead.source || lead.page || 'website', 200),
      'Phone: ' + oneLine(lead.phone, 40),
      '',
      'Notes:',
      String(lead.notes || '').slice(0, 3000),
      '',
      'This email is the durable lead record. Reply directly to answer the seller.'
    ].join('\n');
    const tag = lead.tag === 'partner' ? 'PARTNER' : (lead.tag === 'decoder' ? 'DECODER' : (lead.tag === 'ai-hub' ? 'AI HUB' : (lead.tag === 'lead-magnet' ? 'LEAD MAGNET' : 'CASE')));
    const payload = { from: RESEND_FROM, to: [ALERT_TO], subject: '[' + tag + '] ' + oneLine(lead.pillar, 70) + ' - ' + oneLine(lead.name, 60) + ' (reply same business day, usually within a few hours, 8 AM-8 PM ET)', text };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email || '')) payload.reply_to = lead.email;
    await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + RESEND_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  } catch (e) { /* alert is best-effort; the lead is already saved */ }
}
const ADMIN_KEY = process.env.OWNER_ADMIN_KEY || '';
function isAdmin(req) {
  if (!ADMIN_KEY) return false;
  const got = String(req.headers['x-admin-key'] || '');
  const a = Buffer.from(got), b = Buffer.from(ADMIN_KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function denyAdmin(res) {
  res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ error: 'Owner key required.' }));
}
const paidSessions = new Set();
async function isPaidSession(sessionId) {
  if (!STRIPE_KEY || !sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return false;
  if (paidSessions.has(sessionId)) return true;
  try {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, { headers: { Authorization: `Bearer ${STRIPE_KEY}` } });
    const d = await r.json();
    if (r.ok && (d.payment_status === 'paid' || d.status === 'complete')) { paidSessions.add(sessionId); return true; }
  } catch {}
  return false;
}
const rateBuckets = new Map();
function rateLimited(req, key, max, windowMs) {
  const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const k = key + ':' + ip, now = Date.now();
  const arr = (rateBuckets.get(k) || []).filter(t => now - t < windowMs);
  arr.push(now); rateBuckets.set(k, arr);
  if (rateBuckets.size > 5000) rateBuckets.clear();
  return arr.length > max;
}
const COMPRESSIBLE = /^(text\/|application\/(json|xml|javascript|ld\+json|rss\+xml)|image\/svg\+xml)/;
function enhanceResponse(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.method === 'HEAD') {
    const origEnd = res.end.bind(res);
    res.end = function (chunk, enc, cb) {
      if (typeof chunk === 'function') return origEnd(chunk);
      if (typeof enc === 'function') return origEnd(undefined, enc);
      return origEnd(undefined, enc, cb);
    };
    return;
  }
  const ae = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/.test(ae)) return;
  const origWriteHead = res.writeHead.bind(res), origEnd = res.end.bind(res), origWrite = res.write.bind(res);
  let pending = null, flushed = false;
  res.writeHead = function (code, a, b) {
    const headers = (typeof a === 'object' && a) || b || {};
    pending = { code, headers };
    return res;
  };
  const flush = () => { if (pending && !flushed) { flushed = true; origWriteHead(pending.code, pending.headers); } else if (!pending && !flushed) { flushed = true; } };
  res.write = function (chunk, enc, cb) { flush(); return origWrite(chunk, enc, cb); };
  res.end = function (chunk, enc, cb) {
    if (flushed || !pending || chunk == null || typeof chunk === 'function') { flush(); return origEnd(chunk, enc, cb); }
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof enc === 'string' ? enc : 'utf8');
    const ct = String(pending.headers['Content-Type'] || pending.headers['content-type'] || res.getHeader('content-type') || '');
    flushed = true;
    if (buf.length > 800 && COMPRESSIBLE.test(ct) && !res.getHeader('content-encoding')) {
      const gz = zlib.gzipSync(buf, { level: 6 });
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', gz.length);
      origWriteHead(pending.code, pending.headers);
      return origEnd(gz);
    }
    origWriteHead(pending.code, pending.headers);
    return origEnd(buf);
  };
}
const NOT_FOUND_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | AccountHealthAppeals.com</title><style>body{font-family:system-ui,sans-serif;background:#0d3d38;color:#fff;margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px}a{color:#9ff0e8}img{width:150px;height:150px;object-fit:contain;background:#FBF7EF;border-radius:50%;padding:10px;box-shadow:0 0 0 6px rgba(247,244,238,.18),0 12px 30px rgba(0,0,0,.25)}</style></head><body><main><img src="/mascot-luna-bear.png" alt="Luna Bear rescue mascot" width="140" height="207"><h1>Oops &mdash; our rescue pup couldn&rsquo;t find that page.</h1><p>Let&rsquo;s get you back on the trail.</p><p><a href="/">Home</a> &middot; <a href="/decoder">Notice Decoder</a> &middot; <a href="/checklist">Checklist</a> &middot; <a href="/compare">Compare pricing</a></p></main></body></html>`;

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
  .tulum-bg{position:fixed;inset:0;z-index:0;background:#0e4a47}
  .tulum-veil{position:fixed;inset:0;z-index:1;background:linear-gradient(180deg,rgba(9,42,39,.72) 0%,rgba(242,247,245,.90) 32%,rgba(250,247,241,.95) 100%);pointer-events:none}
  header,main,footer{position:relative;z-index:2}
  a{color:var(--cenote);text-decoration:none} a:hover{text-decoration:underline}
  .wrap{width:min(960px,92vw);margin:0 auto}
  header{background:var(--canopy);color:#fff;border-bottom:1px solid rgba(255,255,255,.14);position:sticky;top:0;z-index:30}
  .nav{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 0;flex-wrap:wrap}
  .brand{color:#fff;font-weight:800;font-size:1.02rem;letter-spacing:-.01em;text-decoration:none}
  .brand-text{display:flex;flex-direction:column;line-height:1.05}
  .brand-text small{font-weight:600;font-size:.68rem;letter-spacing:.03em;color:#d5e2ee}
  .nav-toggle{display:none;align-items:center;justify-content:center;min-height:40px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font:700 .88rem inherit;cursor:pointer}
  .mob-nav{display:none;background:#011833;border-top:1px solid rgba(255,255,255,.12);padding:8px 4vw 14px}
  .mob-nav.open{display:grid;gap:2px}
  .mob-nav a{color:#e6eff7;text-decoration:none;font-weight:700;padding:10px;border-radius:10px}
  .mob-nav a:hover{background:rgba(255,255,255,.08)}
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
  @media (max-width:979px){
    .nav{flex-wrap:nowrap;gap:10px}
    .nav-links{display:none}
    .nav-toggle{display:inline-flex;flex:none}
    .brand{min-width:0}
    .brand-text{font-size:.92rem}
  }
  @media (min-width:980px){
    .nav-toggle,.mob-nav{display:none!important}
  }
  @media (max-width:640px){
    body{font-size:16px}
    .wrap{width:92vw}
    .nav{padding:10px 0;gap:10px}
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

  /* v3 redesign overrides: cream + navy + rescue-green; red reserved for urgency */
  :root{--canopy:#01265a;--cenote:#0d7f5f;--sand:#fbf6ee;--sand2:#f3eadb;--ink:#1b2a36;--muted:#53626e;--border:#e3d8c6;--urgent:#c62828}
  body{background:#fbf6ee;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
  .tulum-bg,.tulum-veil{display:none}
  h1,h2,h3{font-family:ui-serif,Georgia,'Iowan Old Style',serif;letter-spacing:-.01em}
  header{background:#01265a}
  .brand{display:inline-flex;align-items:center;gap:10px}
  .brand img{width:42px;height:42px;flex:none;border-radius:10px;object-fit:cover;box-shadow:0 0 0 2px rgba(255,255,255,.45)}
  .nav-links a{color:#e7eef5}
  .nav-cta{background:#c62828;color:#fff!important}
  .eyebrow{color:#0d7f5f;background:#e3f4ec}
  .trust-bar{background:#e3f4ec;border-color:#bfe3d1;color:#12263a}
  .cta-box{background:linear-gradient(135deg,#01265a,#0a3d78)}
  .btn-primary{background:#0d7f5f} .btn-primary:hover{background:#0a664c}
  th{background:#01265a} footer{background:#01265a}
  .highlight-row td{background:#e3f4ec!important}
  .step-num{background:#01265a}
  .ssr-mobile-bar{background:rgba(1,38,90,.97)} .ssr-mb-p{background:#c62828}
  .quote-end{background:#fff;border:1px solid var(--border);border-radius:18px;padding:22px;margin-top:8px}
  @media (max-width:700px){
    .table-wrap{overflow:visible;border:none;background:transparent}
    .table-wrap table{min-width:0;display:block}
    .table-wrap thead{display:none}
    .table-wrap tbody,.table-wrap tr,.table-wrap td{display:block;width:auto}
    .table-wrap tr{margin:0 0 12px;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:#fff}
    .table-wrap tr.highlight-row{border-color:#0d7f5f}
    .table-wrap td{border:none;padding:8px 14px}
    .table-wrap td::before{content:attr(data-label);display:block;font-size:.72rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#53626e}
  }
  a:focus-visible,button:focus-visible{outline:3px solid #f2a93b;outline-offset:2px}

  .tldr{background:#fff6f3;border:1px solid #e8c4b8;border-radius:16px;padding:18px 20px;margin:0 0 22px}
  .tldr h2{margin:0 0 10px;font-size:1.2rem}
  .tldr ul{margin:0;padding-left:1.2em;display:grid;gap:8px}
  .blog-hero{margin:0 0 20px}
  .blog-hero img{width:100%;height:auto;border-radius:16px;background:#F7F4EE}
  .hub-nav{font-size:.92rem;margin:0 0 18px;line-height:1.6}
  .start-here-index{margin:0 0 28px}
  .start-here-index h2{margin-top:0}
  .hub-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:14px}
  @media(max-width:900px){.hub-grid{grid-template-columns:1fr}}
  .hub-card{display:block;background:#fff;border:1px solid var(--border,#e3d8c6);border-radius:16px;padding:16px 16px 14px;text-decoration:none;color:inherit}
  .hub-card:hover{border-color:var(--cenote,#0d7f5f)}
  .hub-card h3{margin:0 0 6px;font-size:1.05rem}
  .hub-card p{margin:0;font-size:.88rem;color:var(--muted)}
  .hub-card img{width:100%;height:auto;max-height:150px;object-fit:contain;border-radius:12px;margin:0 0 10px;background:#F7F4EE}

  .pay-sheet{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-end;justify-content:center;padding:16px}
  .pay-sheet[hidden]{display:none!important}
  .pay-sheet-backdrop{position:absolute;inset:0;background:rgba(15,39,64,.55)}
  .pay-sheet-card{position:relative;background:#fff;color:#1a1a1a;border-radius:20px 20px 12px 12px;padding:22px 20px 18px;width:min(520px,100%);max-height:min(88vh,720px);overflow:auto;box-shadow:0 20px 50px rgba(15,39,64,.28);z-index:1}
  .pay-sheet-close{position:absolute;top:10px;right:12px;border:0;background:transparent;font-size:1.6rem;line-height:1;cursor:pointer;color:#5c6570}
  .pay-rows{display:grid;gap:8px;margin:14px 0}
  .pay-rows .btn{width:100%}
  .pay-rows .btn.preselect{box-shadow:0 0 0 3px #c4472c}
  .pay-note{font-size:.88rem;margin:8px 0 0;text-align:center}
  .ssr-sticky{position:fixed;left:0;right:0;bottom:0;z-index:40;display:none;gap:12px;align-items:center;justify-content:center;padding:10px 16px 14px;background:rgba(15,39,64,.96)}
  .ssr-sticky .quiet{color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:3px;font-size:.9rem}
  .btn-urgent{background:#c4472c;color:#fff}
  .btn-urgent:hover{background:#a83822}
  .burn-box{border:1px solid #e8c4b8;background:#fff6f3;border-radius:14px;padding:18px 20px;margin:0 0 22px}
  .burn-box h2{margin:0 0 8px;color:#8a2b1a}
  @media(max-width:980px){.ssr-sticky{display:flex}}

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


function paySheetHtml(paypalMeUrl) {
  const paypal = paypalMeUrl
    ? `<p class="pay-note"><a href="${escapeHtml(paypalMeUrl)}" rel="noopener noreferrer">Pay with PayPal.me instead</a></p>`
    : '';
  return `
<div id="paySheet" class="pay-sheet" hidden aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="paySheetTitle">
  <div class="pay-sheet-backdrop" data-close-pay tabindex="-1"></div>
  <div class="pay-sheet-card">
    <button type="button" class="pay-sheet-close" data-close-pay aria-label="Close">&times;</button>
    <h2 id="paySheetTitle">Get help now</h2>
    <p>Pick a plan and go to secure checkout. Usually 1 or 2 taps.</p>
    <div class="pay-rows">
      <button type="button" class="btn btn-urgent" data-buy="svc-expedited">Emergency Rescue — $1,299</button>
      <button type="button" class="btn btn-primary" data-buy="svc-section3">Full Rescue — $999</button>
      <button type="button" class="btn btn-primary" data-buy="svc-plus">Rescue Plus — $549</button>
      <button type="button" class="btn btn-primary" data-buy="svc-starter">Rescue Starter — $249</button>
      <button type="button" class="btn btn-ghost" data-buy="svc-ahr">Account Health &amp; IP — $549</button>
      <button type="button" class="btn btn-ghost" data-buy="svc-asin">ASIN / Buy Box — $549</button>
      <button type="button" class="btn btn-ghost" data-buy="svc-ungating">Ungating (1 brand) — $199</button>
      <button type="button" class="btn btn-ghost" data-buy="prod-poa">DIY POA Kit — $69</button>
    </div>
    ${paypal}
    <p class="pay-note">${QUOTE_CTA.replace('Send us your issue and get your own custom quote.', '<a href="/#review" data-close-pay>Send us your issue and get your own custom quote.</a>')}</p>
    <p class="pay-note"><a href="/terms#refunds">Refunds &amp; terms</a></p>
  </div>
</div>
<div class="ssr-sticky">
  <button type="button" class="btn btn-urgent" data-open-pay>Get help now</button>
  <a class="quiet" href="/#review">Custom quote</a>
</div>`;
}

function payButtonsForService(slug) {
  const sets = {
    'amazon-section-3-reinstatement': [
      ['svc-plus', 'Rescue Plus — $549'],
      ['svc-section3', 'Full Rescue — $999'],
      ['svc-expedited', 'Emergency Rescue — $1,299']
    ],
    'amazon-account-health-appeal': [
      ['svc-ahr', 'Account Health & IP — $549'],
      ['svc-plus', 'Rescue Plus — $549'],
      ['svc-expedited', 'Emergency Rescue — $1,299']
    ],
    'amazon-brand-ungating': [
      ['svc-ungating', 'Ungating (1 brand) — $199']
    ],
    'amazon-asin-suppression-recovery': [
      ['svc-asin', 'ASIN / Buy Box — $549'],
      ['svc-ahr', 'Account Health & IP — $549']
    ]
  };
  const rows = sets[slug] || [['svc-plus', 'Rescue Plus — $549']];
  return rows.map(([id, label]) => `<button type="button" class="btn btn-urgent" data-buy="${id}">${label}</button>`).join('');
}

function renderLayout({ title, description, canonicalPath, jsonLd, bodyHtml, ogType = 'article', robots = 'index, follow, max-image-preview:large, max-snippet:-1' }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const safeTitle = pageTitle(title);
  const safeDesc = fitMeta(description, 160);
  const ld = jsonLd && typeof jsonLd === 'object' ? JSON.parse(JSON.stringify(jsonLd)) : { '@context': 'https://schema.org', '@type': 'WebPage', name: safeTitle };
  const org = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: BRAND_NAME,
    slogan: BRAND_TAGLINE,
    url: `${SITE_URL}/`,
    email: SUPPORT_EMAIL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    sameAs: [X_URL]
  };
  let ldOut;
  if (Array.isArray(ld['@graph'])) {
    ld['@graph'].push(org);
    ldOut = ld;
  } else {
    const page = { ...ld };
    delete page['@context'];
    ldOut = { '@context': 'https://schema.org', '@graph': [org, page] };
  }
  const navLinks = `
        <a href="/services/amazon-section-3-reinstatement">Section 3</a>
        <a href="/services/amazon-account-health-appeal">Account Health</a>
        <a href="/services/amazon-brand-ungating">Ungating</a>
        <a href="/#about">About</a>
        <a href="/ai-hub">Free AI Hub</a>
        <a href="/decoder">Free Decoder</a>
        <a href="/blog">Blog</a>
        <a href="/compare">Compare</a>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(safeTitle)}</title>
  <meta name="description" content="${escapeHtml(safeDesc)}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:site_name" content="${escapeHtml(BRAND_NAME)}" />
  <meta property="og:title" content="${escapeHtml(safeTitle)}" />
  <meta property="og:description" content="${escapeHtml(safeDesc)}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:image" content="${SITE_URL}/og-image.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Account Health Appeals: a navy shield in a stone arch over a wooden door with a key." />
  <meta property="og:locale" content="en_US" />
  <meta name="robots" content="${escapeHtml(robots)}" />
  <meta name="theme-color" content="${BRAND_NAVY}" />
  <meta name="twitter:image" content="${SITE_URL}/og-image.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(safeTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(safeDesc)}" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <script type="application/ld+json">${JSON.stringify(ldOut)}</script>
  <style>${SSR_STYLES}</style>
</head>
<body>
  <div class="tulum-bg" aria-hidden="true"></div>
  <div class="tulum-veil" aria-hidden="true"></div>
  <header>
    <div class="wrap nav">
      <a href="/" class="brand"><img src="/icons/icon-192.png" alt="" width="42" height="42" /><span class="brand-text">${BRAND_NAME}<small>${BRAND_TAGLINE}</small></span></a>
      <nav class="nav-links" aria-label="Primary">${navLinks}
        <a href="/#review" class="nav-cta">Free case review</a>
      </nav>
      <button type="button" class="nav-toggle" id="mobNavBtn" aria-expanded="false" aria-controls="mobNav">Menu</button>
    </div>
    <nav class="mob-nav" id="mobNav" aria-label="Mobile">${navLinks}
      <a href="/#review">Free case review</a>
      <a href="/scanner">Listing Scanner</a>
    </nav>
  </header>
  <main><div class="wrap">${bodyHtml}</div></main>
  <footer>
    <div class="wrap footer-flex">
      <div><strong>${BRAND_NAME}</strong> · ${BRAND_TAGLINE}<br/>${HOURS_LINE}<br/>Email: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> · <a href="${X_URL}" rel="noopener noreferrer">X @AcctHealthApp</a><br/>Independent consultants · Not affiliated with Amazon.com, Inc.</div>
      <div style="display:flex;gap:14px;flex-wrap:wrap">
        <a href="/">Home</a>
        <a href="/#review">Free case review</a>
        <a href="/blog">Blog</a>
        <a href="/compare">Compare</a>
        <a href="/ai-hub">Free AI Hub</a>
        <a href="/scanner">Listing Scanner</a>
        <a href="/decoder">Notice Decoder</a>
        <a href="/checklist">Checklist</a>
        <a href="/#about">About</a>
        <a href="/partners">Partners</a>
        <a href="/terms">Terms</a>
        <a href="/privacy">Privacy</a>
        <a href="/sitemap.xml">Sitemap</a>
        <a href="/llms.txt">LLMs.txt</a>
      </div>
    </div>
  </footer>
  ${paySheetHtml(PAYPAL_ME_URL)}
  <script src="/pay.js" defer></script>
  <script>
  (function(){
    var b=document.getElementById('mobNavBtn'), n=document.getElementById('mobNav');
    if(!b||!n)return;
    b.addEventListener('click',function(){
      var open=n.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  })();
  </script>
  ${SSR_BEACON}
</body>
</html>`;
}


function notFoundPage() {
  return renderLayout({
    title: 'Page not found',
    description: 'That page is not on Account Health Appeals.',
    canonicalPath: '/',
    robots: 'noindex',
    ogType: 'website',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Page not found' },
    bodyHtml: '<h1>Page not found</h1><p class="lead">That link does not go anywhere.</p><p><a href="/">Home</a> · <a href="/#review">Send us your issue for a custom quote</a> · <a href="/decoder">Notice Decoder</a> · <a href="/compare">Compare pricing</a></p>'
  });
}

function renderPrivacyPage() {
  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Privacy</div>
    <h1>Privacy</h1>
    <div class="card">
      <p>Account Health Appeals is operated by Luna Bear, LLC, New Bedford, Massachusetts. Contact: <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a>.</p>
      <p><strong>What we collect.</strong> If you send a case review or partner inquiry, we collect the name, email, and case details you submit, plus basic technical data such as your IP address and browser for security and spam prevention. If you pay, Stripe collects your payment details on Stripe Checkout. We do not store full card numbers on our servers.</p>
      <p><strong>How we use it.</strong> We use your information to reply to your case, deliver the service you bought, send transactional messages, and keep a record of the work. We do not sell your information.</p>
      <p><strong>Payments.</strong> Payments are processed by Stripe, Inc. Stripe’s privacy policy applies to data they collect at checkout.</p>
      <p><strong>Retention.</strong> Verification documents you share for a case are used only for that case and are deleted within 30 days of case closure, or sooner on request. Lead and billing records are kept as needed to provide the service, meet tax and legal duties, and resolve disputes.</p>
      <p><strong>Contact / requests.</strong> Email <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a> to ask what we hold, or to request a correction or deletion.</p>
    </div>`;
  return renderLayout({
    title: 'Privacy',
    description: 'How Account Health Appeals collects, uses, and retains information, including Stripe payments and case documents.',
    canonicalPath: '/privacy',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Privacy', url: `${SITE_URL}/privacy` },
    bodyHtml,
    ogType: 'website'
  });
}

function renderTermsPage() {
  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Terms &amp; Disclaimers</div>
    <h1>Terms, Refund Policy &amp; Disclaimers</h1>
    <div class="card">
      <p>These terms apply to purchases made on or after December 5, 2026. Earlier purchases keep the terms that applied when they were bought.</p>
      <p><strong>Who we are.</strong> Account Health Appeals is operated by Luna Bear, LLC, New Bedford, Massachusetts. Contact: <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a>.</p>
      <p><strong>Who does the work.</strong> Lee Garr &amp; team reviews every Plan of Action before it is delivered. Drafts are prepared by our team using AI-assisted research.</p>
      <p><strong>No platform affiliation:</strong> Account Health Appeals (E-Commerce Solutions) is an independent consultancy. We are not affiliated with, endorsed by, or connected to Amazon.com, Inc., Shopify Inc., Squarespace, Inc., eBay Inc., or Walmart Inc. Amazon, Amazon.com, Seller Central, and related marks are trademarks of Amazon.com, Inc. or its affiliates. We are not affiliated with Amazon.</p>
      <p><strong>No promised outcomes, not legal advice:</strong> Marketplace approvals, rankings, and reinstatements depend on third-party platform reviews and genuine documentation. Amazon makes the final decision. Our services are operational and educational, not legal representation, psychotherapy, or counseling.</p>
      <p><strong>Turnaround and revisions</strong> (for new purchases on or after December 5, 2026):</p>
      <ul>
        <li>First draft: typically within 24–48 hours after Intake Confirmation on Rescue Starter, Rescue Plus, Full Rescue, and the ASIN, Account Health, and ungating services.</li>
        <li>Emergency Rescue: typically a same-day start and a first draft typically the same day. <!-- TODO(owner): confirm cutoff times and the remedy if a same-day window is missed. --></li>
        <li>Revision Rounds: one Revision Round on Rescue Starter, Rescue Plus, and Full Rescue. Emergency Rescue includes two Revision Rounds. <!-- TODO(owner): confirm Emergency is the top plan, and the price of an extra revision if requested. --></li>
        <li>Follow-up help: 30 days on every plan, starting when the first draft is delivered.</li>
      </ul>
      <p><strong>Digital products:</strong> Instant-download PDF playbooks are final once downloaded, except for verified duplicate billing or technical non-delivery. Subscriptions renew monthly until canceled.</p>
      <p><strong>Canceling and changes:</strong> To cancel a subscription or ask about a service purchase, email <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a>. We will confirm the cancellation or change in writing.</p>
      <p id="refunds"><strong>Service questions and refunds:</strong> Email help@accounthealthappeals.com before you buy if you are unsure which plan fits. We handle service refund requests case by case, in good faith. <!-- TODO(owner): add the refund percentage and conditions once decided; do not show a number until then. --></p>
      <p><strong>Your documents:</strong> Verification documents you share for a case are used only for that case and are deleted within 30 days of case closure, or sooner on request. Never send your Amazon password or Seller Central login.</p>
      <p><strong>Contact:</strong> <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a></p>
    </div>`;
  return renderLayout({
    title: 'Terms and Refunds',
    description: 'Terms, refunds, and disclaimers for Account Health Appeals. Independent consultancy. No guarantee of reinstatement.',
    canonicalPath: '/terms',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Terms & Disclaimers', url: `${SITE_URL}/terms` },
    bodyHtml,
    ogType: 'website'
  });
}

function renderDownloadsPage(itemIds, verifiedMode, sessionId) {
  const uniqueFiles = [];
  itemIds.forEach(id => {
    const prod = DIGITAL_PRODUCTS[id];
    if (prod && Array.isArray(prod.files)) {
      prod.files.forEach(f => {
        if (!uniqueFiles.includes(f)) uniqueFiles.push(f);
      });
    }
  });
  const list = uniqueFiles;

  const isAiPro = itemIds.includes('sub-ai-pro');
  const bodyHtml = `
    <div class="card">
      <span class="eyebrow">${verifiedMode === 'stripe' ? 'Payment Verified · Instant Access' : 'Instant Playbook Access · Support via help@accounthealthappeals.com'}</span>
      <h1>Thank you. Your downloads are ready</h1>
      <p class="lead">${isAiPro
        ? 'Welcome to Amazon AI Command Center Pro. Download your self-hosted Amazon Seller MCP Starter Kit and the DIY POA Kit below, then email <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a> with your preferred times so we can book your live 1-on-1 setup call.'
        : 'Download your files below. If you bought a rescue service, please email your suspension notice to <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a> (never include passwords) so we can start your case.'}</p>
      <div style="display:grid;gap:12px">
        ${list.map(f => {
          const isZip = f.toLowerCase().endsWith('.zip');
          return `
          <div style="padding:16px;border:1px solid var(--border);border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#fcfaf6">
            <div>
              <strong>${escapeHtml(f.replace(/_/g, ' ').replace(/\.(pdf|zip)$/i, ''))}</strong>
              <div style="font-size:.82rem;color:var(--muted)">${isZip ? 'Self-Hosted Starter Kit (.zip) · Instant Download' : 'PDF Playbook · Instant Download'}</div>
            </div>
            <a href="/api/download/${encodeURIComponent(f)}${sessionId ? '?session_id=' + encodeURIComponent(sessionId) : ''}" class="btn btn-primary" rel="nofollow">${isZip ? 'Download ZIP' : 'Download PDF'}</a>
          </div>`;
        }).join('')}
      </div>
    </div>`;

  return renderLayout({
    title: 'Your Downloads',
    description: 'Download page for Account Health Appeals files after checkout.',
    canonicalPath: '/downloads',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Digital Downloads' },
    bodyHtml,
    ogType: 'website'
  });
}

const SERVICE_GUIDE_SLUGS = {
  'amazon-section-3-reinstatement': [
    'amazon-section-3-reinstatement-plan-of-action',
    'amazon-section-3-video-verification-interview-prep',
    'amazon-related-account-suspension-section-3-separation-proof'
  ],
  'amazon-account-health-appeal': [
    'amazon-ahr-violation-removal-playbook',
    'amazon-180-day-3-strike-ip-violation-brand-registry-reseller-role',
    'amazon-inauthentic-complaint-supply-chain-audit'
  ],
  'amazon-brand-ungating': [
    'amazon-brand-ungating-invoice-requirements',
    'amazon-error-5665-brand-name-approval',
    'amazon-restricted-category-approval-checklist'
  ],
  'amazon-asin-suppression-recovery': [
    'amazon-asin-suppression-buy-box-recovery',
    'amazon-buy-box-suppressed-higher-than-average-price-new-seller-rotation',
    'amazon-error-8541-brand-name-change-variation-flat-file-fix'
  ]
};

function guidesForService(slug, allGuides) {
  const bySlug = new Map(allGuides.map(g => [g.slug, g]));
  return (SERVICE_GUIDE_SLUGS[slug] || []).map(s => bySlug.get(s)).filter(Boolean).slice(0, 3);
}

function renderServicePage(svc, allGuides) {
  const prod = DIGITAL_PRODUCTS[svc.relatedProductId] || DIGITAL_PRODUCTS['prod-poa'];
  const relatedGuides = guidesForService(svc.slug, allGuides);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: svc.title,
        description: svc.metaDescription,
        provider: { '@type': 'ProfessionalService', name: BRAND_NAME, slogan: BRAND_TAGLINE, url: SITE_URL, email: SUPPORT_EMAIL, sameAs: [X_URL] },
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
    <div class="trust-bar"><strong>27 Combined Years on Amazon:</strong> Direct operator-led execution with Lee Garr &amp; Team — Email <a href="mailto:help@accounthealthappeals.com"><strong>help@accounthealthappeals.com</strong></a> · Typical Turnaround: <strong>${escapeHtml(svc.turnaround)}</strong>.</div>
    <div class="card">
      <h2 style="margin-top:0">What’s Included (${escapeHtml(svc.priceRange)})</h2>
      <ol class="steps">
        ${svc.deliverables.map((d, i) => `<li><span class="step-num">${i + 1}</span><span>${escapeHtml(d)}</span></li>`).join('')}
      </ol>
    </div>
    <div class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">Pay now or start free</div>
        <h3 style="color:#fff;font-size:1.35rem;margin:4px 0">Go to checkout in one tap</h3>
        <p>${escapeHtml(prod.desc)}</p>
        <p style="font-size:.85rem;margin:0"><a href="/terms#refunds" style="color:#fff">Refunds &amp; terms</a></p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${payButtonsForService(svc.slug)}
        <button type="button" class="btn btn-ghost" data-open-pay>See all plans</button>
        <a href="/#review" class="btn btn-ghost">Free case review</a>
      </div>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Frequently Asked Questions</h2>
      ${svc.faqs.map(f => `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p style="margin-bottom:0">${escapeHtml(f.a)}</p></div>`).join('')}
    </div>
    <h2>Related Free Operator Guides</h2>
    <div class="grid">
      ${relatedGuides.map(g => `<a href="/guides/${encodeURIComponent(g.slug)}" class="card" style="margin-bottom:0;display:block"><h3>${escapeHtml(g.title)}</h3><p style="font-size:.88rem;color:var(--muted);margin-bottom:8px">${escapeHtml(g.summary.slice(0, 120))}...</p><strong style="font-size:.85rem">Read Guide &rarr;</strong></a>`).join('')}
    </div>
    <section class="quote-end">
      <h2>${escapeHtml(QUOTE_CTA)}</h2>
      <p><a class="btn btn-primary" href="/#review">Send us your issue - get a custom quote</a></p>
      <p style="margin-bottom:0">Or email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> for a custom quote.</p>
    </section>`;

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
    name: 'Amazon appeal pricing comparison',
    url: `${SITE_URL}/compare`,
    description: 'Transparent side-by-side comparison of Amazon suspension appeal pricing, turnaround times, and service models.'
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Compare Services</div>
    <span class="eyebrow">2026–2027 Transparent Industry Benchmark</span>
    <h1>Amazon Reinstatement &amp; Account Health Service Pricing Compared</h1>
    <p class="lead">Prices for Amazon appeal help range from roughly $250 for a written Plan of Action to $5,000 for expedited agency work, and many providers hide pricing behind a sales call. Here is how we compare against publicly published tiers. Providers change prices often, so confirm on their sites. We are not affiliated with any provider listed, or with Amazon.</p>
    <div class="burn-box">
      <h2>Don’t get burned</h2>
      <p>Be careful with anyone who “guarantees” reinstatement, charges thousands upfront before reading the case, pressures you to pay today, or asks for your Seller Central password. Start with our free Notice Decoder and checklist. Pay only if you want us to write it, at flat, upfront prices.</p>
    </div>
    <div style="margin-bottom:24px">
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
            <td><strong>Account Health Appeals</strong></td>
            <td>Operator-led (27 yrs on Amazon combined; 43 yrs eBay combined)</td>
            <td>$249 Starter · $549 Plus · $999 Full · $1,299 Emergency</td>
            <td>$199/brand ungating · $549 ASIN &amp; Buy Box</td>
            <td>26 free guides, calculators, and a $69 DIY POA Kit</td>
          </tr>
        <tr>
          <td>Exclusiva Inc</td>
          <td>Document service</td>
          <td>$249 account appeal / $499 appeal + escalation plan</td>
          <td>$99 listing appeal</td>
          <td>None published</td>
        </tr>
        <tr>
          <td>ListingAudit</td>
          <td>Human-reviewed POA</td>
          <td>$499 (up to 3 response rounds)</td>
          <td>Not published</td>
          <td>None published</td>
        </tr>
        <tr>
          <td>Seller Pickle</td>
          <td>Reinstatement service</td>
          <td>$599 (support to final decision)</td>
          <td>Not published</td>
          <td>None published</td>
        </tr>
        <tr>
          <td>Motion Trust Digital</td>
          <td>Agency</td>
          <td>From $1,499 (complex from $2,999)</td>
          <td>Listing recovery from $499</td>
          <td>Guides</td>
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
    <p style="font-size:.88rem;color:var(--muted);margin:-8px 0 22px">Honest take: nobody can guarantee reinstatement, because Amazon decides. Lower-priced services are a fair fit for simple cases. Choose us when you want a named operator, a custom Plan of Action built from your own documents, and revision support. Published prices checked Dec 2026; they may have changed.</p>
    <div class="cta-box">
      <div style="max-width:560px">
        <h3 style="color:#fff;font-size:1.3rem;margin-bottom:6px">Ready for calm, direct help from real Amazon operators?</h3>
        <p>Start with the free tools, the $69 DIY POA Kit, or a custom quote from Lee Garr &amp; Team.</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a href="/#pricing" class="btn btn-primary">See Prices &amp; Start</a>
        <a href="/blog/amazon-reinstatement-service-pricing-comparison-2026" class="btn btn-ghost">Read Full Breakdown</a>
      </div>
    </div>
    <script>
    (function(){
      document.querySelectorAll('.table-wrap table').forEach(function(table){
        var heads=[].map.call(table.querySelectorAll('th'),function(th){return th.textContent.trim()});
        table.querySelectorAll('tbody tr').forEach(function(tr){
          [].forEach.call(tr.children,function(td,i){td.setAttribute('data-label',heads[i]||'')});
        });
      });
    })();
    </script>`;

  return renderLayout({
    title: 'Appeal Pricing Comparison',
    description: 'Compare published Amazon appeal prices, including Account Health Appeals plans from $69 to $1,299.',
    canonicalPath: '/compare',
    jsonLd,
    bodyHtml
  });
}


function sortBlogPosts(posts) {
  return posts.slice().sort((a, b) => {
    const ah = Boolean(a.featuredHub), bh = Boolean(b.featuredHub);
    if (ah && bh) return (a.hubOrder || 99) - (b.hubOrder || 99);
    if (ah) return -1;
    if (bh) return 1;
    return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
  });
}

function hubNavHtml(allPosts, currentSlug) {
  const hubs = sortBlogPosts(allPosts).filter(p => p.featuredHub);
  if (!hubs.length) return '';
  return `<nav class="hub-nav" aria-label="Start here"><strong>Start here:</strong> ${hubs.map(p => p.slug === currentSlug
    ? `<strong>${escapeHtml(p.hubLabel || p.title)}</strong>`
    : `<a href="/blog/${encodeURIComponent(p.slug)}">${escapeHtml(p.hubLabel || p.title)}</a>`
  ).join(' · ')}</nav>`;
}

function tldrHtml(post) {
  const items = Array.isArray(post.tldr) ? post.tldr.slice(0, 3) : [];
  if (items.length < 3) return '';
  return `<aside class="tldr" aria-labelledby="tldr-h"><h2 id="tldr-h">TL;DR</h2><ul>${items.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul></aside>`;
}

function blogCtaHtml(post) {
  const cta = post.cta || {};
  const terms = `<p style="font-size:.85rem;margin:0"><a href="/terms#refunds" style="color:#fff">Refunds &amp; terms</a></p>`;
  if (cta.mode === 'contact') {
    return `
    <div class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">A next step, if you want it</div>
        <h3 style="color:#fff;font-size:1.3rem;margin:4px 0">${escapeHtml(cta.headline || 'Ask us about building your own store')}</h3>
        <p>${escapeHtml(cta.text || '')}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a href="/?reason=website#review" class="btn btn-primary">Ask about a store or other channel</a>
        <a href="/#review" class="btn btn-ghost">Free case review</a>
      </div>
    </div>`;
  }
  const buyId = (cta.buyId && DIGITAL_PRODUCTS[cta.buyId]) ? cta.buyId
    : (post.relatedProductId && DIGITAL_PRODUCTS[post.relatedProductId] && String(post.relatedProductId).indexOf('svc-') === 0)
      ? post.relatedProductId
      : 'svc-plus';
  const prod = DIGITAL_PRODUCTS[buyId] || DIGITAL_PRODUCTS['svc-plus'];
  const buyLabel = cta.buyLabel || `Pay for ${prod.name} — $${Math.round(prod.priceCents / 100)}`;
  const extra = (cta.secondaryBuyId && DIGITAL_PRODUCTS[cta.secondaryBuyId])
    ? `<button type="button" class="btn btn-ghost" data-buy="${escapeHtml(cta.secondaryBuyId)}">${escapeHtml(cta.secondaryBuyLabel || DIGITAL_PRODUCTS[cta.secondaryBuyId].name)}</button>`
    : '';
  const text = cta.text || (prod && prod.desc) || '';
  const headline = cta.headline || 'Go to checkout, or start with a free review';
  return `
    <div class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">Get help now</div>
        <h3 style="color:#fff;font-size:1.3rem;margin:4px 0">${escapeHtml(headline)}</h3>
        <p>${escapeHtml(text)}</p>
        ${terms}
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary" data-buy="${escapeHtml(buyId)}">${escapeHtml(buyLabel)}</button>
        ${extra}
        <button type="button" class="btn btn-ghost" data-open-pay>See all plans</button>
        <a href="/#review" class="btn btn-ghost">Free case review</a>
      </div>
    </div>`;
}


function leadMagnetHtml(sourcePath, shareTitle, shareUrl) {
  const safeSrc = escapeHtml(sourcePath || '/blog');
  const shareBtn = (shareTitle && shareUrl)
    ? `<a href="https://x.com/intent/tweet?text=${encodeURIComponent(shareTitle + '\n\n' + shareUrl + '?utm_source=x&utm_medium=social')}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" style="border-color:var(--navy);color:var(--navy);font-size:.86rem">Share on X (Twitter)</a>`
    : '';
  return `
    <section class="card" style="background:#f3f9f6;border:1.5px solid #bfe3d1" aria-label="Free Amazon Seller AI Toolkit">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <span class="eyebrow" style="background:#0d7f5f;color:#fff">Free Seller Toolkit &middot; Instant Unlock</span>
          <h2 style="margin:6px 0 4px;font-size:1.3rem">Get Your Custom 7-Day Amazon Profit &amp; Health Checklist</h2>
          <p style="margin:0;color:var(--muted);font-size:.94rem">Tell us your #1 bottleneck below to unlock a tailored 3-step action plan + our 42 free ChatGPT, Claude &amp; Gemini Amazon skills.</p>
        </div>
        ${shareBtn}
      </div>
      <form class="aha-lead-magnet-form" data-source="${safeSrc}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:end">
        <div>
          <label style="display:block;font-size:.82rem;font-weight:700;margin-bottom:4px">Email Address</label>
          <input type="email" name="email" required placeholder="Your email" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid #cbd8d2;font-size:.92rem;background:#fff" />
        </div>
        <div>
          <label style="display:block;font-size:.82rem;font-weight:700;margin-bottom:4px">#1 Store Focus</label>
          <select name="focus" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid #cbd8d2;font-size:.92rem;background:#fff">
            <option value="Cut Wasted PPC Spend">Cut Wasted PPC Spend</option>
            <option value="Protect or Fix Account Health">Protect or Fix Account Health</option>
            <option value="Lift Listing SEO & Conversion">Lift Listing SEO &amp; Conversion</option>
            <option value="Audit FBA Fees & Margins">Audit FBA Fees &amp; Margins</option>
          </select>
        </div>
        <button type="submit" class="btn btn-primary" style="min-height:42px;cursor:pointer">Unlock My Free Plan</button>
      </form>
      <div class="aha-lead-magnet-out" style="display:none;margin-top:14px;padding:14px;border-radius:12px;background:#fff;border:1px solid #bfe3d1;font-size:.92rem"></div>
    </section>
    <script>
    (function(){
      if(window.__ahaLeadMagnetBound)return; window.__ahaLeadMagnetBound=true;
      var PLANS={
        'Cut Wasted PPC Spend':['1. Drop your 30-day Search Term CSV into our private in-browser analyzer (zero upload) to flag 0-order bleeders.','2. Export the Negative Exact CSV and run our "Search Term Bleeder Audit" AI skill.','3. Graduate 2+ order winners below your breakeven ACoS into controlled Exact campaigns.'],
        'Protect or Fix Account Health':['1. Paste any Seller Central warning into our free Notice Decoder to verify which trigger fired.','2. Run live titles and bullets through our free Listing Risk Scanner to scrub pesticide/FDA triggers.','3. Follow the 15-minute Monday Account Health checklist and delete zero-stock dead SKUs.'],
        'Lift Listing SEO & Conversion':['1. Upload your Business Report CSV in our private analyzer to spot high-session ASINs under 10% CVR.','2. Run our free "Rufus AI-Search Listing Rewriter" and "Main Image CTR Brief" skills.','3. Re-check the revised copy in our free Listing Risk Scanner before saving in Seller Central.'],
        'Audit FBA Fees & Margins':['1. Enter your unit price, COGS, and FBA fees in our free Breakeven TACoS Calculator.','2. Run our "FBA Dimension Overcharge & Cubiscan Claim Finder" AI skill on top-20 SKUs.','3. Trim ad bids or test a $1-$2 price lift on any SKU sitting below 15% net margin.']
      };
      document.addEventListener('submit', function(e){
        var f=e.target.closest&&e.target.closest('.aha-lead-magnet-form');
        if(!f)return;
        e.preventDefault();
        var email=(f.querySelector('[name="email"]')||{}).value||'';
        var focus=(f.querySelector('[name="focus"]')||{}).value||'Cut Wasted PPC Spend';
        var btn=f.querySelector('button[type="submit"]');
        var out=f.parentElement.querySelector('.aha-lead-magnet-out');
        var src=f.getAttribute('data-source')||location.pathname;
        if(btn){btn.disabled=true;btn.textContent='Unlocking...';}
        fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Blog Seller Lead',email:email.trim(),tag:'lead-magnet',source:src,pillar:'Seller Toolkit',detail:focus,notes:'Unlocked 7-day checklist from '+src})}).catch(function(){});
        try{fetch('/api/seo/signal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:location.pathname,event:'lead_submit'})}).catch(function(){});}catch(err){}
        var steps=PLANS[focus]||PLANS['Cut Wasted PPC Spend'];
        if(out){
          out.style.display='block';
          out.innerHTML='<strong>Your 3-Step Quick-Win Plan ('+focus.replace(/</g,'&lt;')+'):</strong><ul style="margin:8px 0 12px;padding-left:18px">'+steps.map(function(s){return '<li>'+s+'</li>';}).join('')+'</ul><div style="display:flex;gap:10px;flex-wrap:wrap"><a href="/ai-hub" class="btn btn-primary" style="font-size:.86rem">Open 42 Free AI Skills &amp; CSV Tools</a><a href="/ai-hub#pro" class="btn btn-ghost" style="border-color:#0F2740;color:#0F2740;font-size:.86rem">Go Pro &mdash; $149/mo (Half of $347/mo)</a></div>';
        }
        if(btn){btn.textContent='Plan Unlocked';}
      });
    })();
    </script>`;
}

function renderBlogIndex(posts) {
  const ordered = sortBlogPosts(posts);
  const hubs = ordered.filter(p => p.featuredHub);
  const rest = ordered.filter(p => !p.featuredHub);
  const card = (p) => `
        <article class="card" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <span class="eyebrow">${escapeHtml(p.category)}</span>
            <h2 style="margin-top:4px;font-size:1.22rem"><a href="/blog/${encodeURIComponent(p.slug)}" style="color:var(--canopy)">${escapeHtml(p.title)}</a></h2>
            <p style="font-size:.9rem;color:var(--muted)">${escapeHtml(p.excerpt)}</p>
          </div>
          <div style="font-size:.82rem;color:var(--muted);border-top:1px solid #ece3d5;padding-top:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <span>${escapeHtml(p.publishedAt)} · ${escapeHtml(p.readTime)}</span>
            <a href="/blog/${encodeURIComponent(p.slug)}"><strong>Read article &rarr;</strong></a>
          </div>
        </article>`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: BRAND_NAME + ' Blog',
    url: `${SITE_URL}/blog`,
    description: 'Short, practical guides on Amazon account appeals, staying safe during a suspension, reducing losses, and diversifying beyond a single sales channel.'
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Blog</div>
    <span class="eyebrow">Seller education</span>
    <h1>A calm place to start if you are locked out</h1>
    <p class="lead">Short reads on how an appeal works, how to avoid panic decisions, how to work issues one at a time, and how to protect the rest of your business. We never promise reinstatement. Amazon makes the final decision.</p>
    ${hubs.length ? `
    <section class="start-here-index" aria-labelledby="hub-h">
      <h2 id="hub-h">Start here</h2>
      <p>Six practical guides, in a sensible order. Each one opens with a three-point TL;DR.</p>
      <div class="hub-grid">
        ${hubs.map(p => `
          <a class="hub-card" href="/blog/${encodeURIComponent(p.slug)}">
            ${p.heroImage && p.heroImage.src ? `<img src="${escapeHtml(p.heroImage.src)}" alt="${escapeHtml(p.heroImage.alt || '')}" width="${escapeHtml(String(p.heroImage.width || 1152))}" height="${escapeHtml(String(p.heroImage.height || 864))}" loading="lazy" />` : ''}
            <h3>${escapeHtml(p.hubLabel || p.title)}</h3>
            <p>${escapeHtml((p.excerpt || '').slice(0, 140))}${(p.excerpt || '').length > 140 ? '…' : ''}</p>
          </a>`).join('')}
      </div>
    </section>` : ''}
    ${leadMagnetHtml('/blog', 'Free Amazon Seller Guides & 42 AI Skills for ChatGPT, Claude & Gemini', `${SITE_URL}/blog`)}
    ${rest.length ? `<h2>More articles</h2><div class="grid">${rest.map(card).join('')}</div>` : ''}`;

  return renderLayout({
    title: 'Amazon Appeal Blog',
    description: 'Practical Amazon appeal, Account Health, and ungating articles. We never promise reinstatement.',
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
        publisher: { '@type': 'Organization', name: BRAND_NAME, slogan: BRAND_TAGLINE, url: SITE_URL, sameAs: [X_URL] },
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

  const related = (post.featuredHub
    ? sortBlogPosts(allPosts).filter(p => p.featuredHub && p.slug !== post.slug)
    : allPosts.filter(p => p.slug !== post.slug)
  ).slice(0, 2);
  const serviceLink = post.relatedServiceSlug
    ? ` · <a href="/services/${escapeHtml(post.relatedServiceSlug)}">View related service</a>`
    : '';
  const hero = (post.heroImage && post.heroImage.src)
    ? `<div class="blog-hero"><img src="${escapeHtml(post.heroImage.src)}" alt="${escapeHtml(post.heroImage.alt || '')}" width="${escapeHtml(String(post.heroImage.width || 1152))}" height="${escapeHtml(String(post.heroImage.height || 864))}" /></div>`
    : '';
  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; <a href="/blog">Blog</a> &rsaquo; ${escapeHtml(post.category)}</div>
    <span class="eyebrow">${escapeHtml(post.category)} · ${escapeHtml(post.readTime)}</span>
    <h1>${escapeHtml(post.title)}</h1>
    <div class="trust-bar">By <strong>${escapeHtml(post.author)}</strong> · Updated ${escapeHtml(post.updatedAt || post.publishedAt)}${serviceLink} · <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a>.</div>
    ${hubNavHtml(allPosts, post.slug)}
    ${tldrHtml(post)}
    ${hero}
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
    ${leadMagnetHtml(`/blog/${post.slug}`, post.title, `${SITE_URL}/blog/${post.slug}`)}
    ${blogCtaHtml(post)}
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
  const mappedId = { 'prod-ungate': 'svc-ungating', 'prod-seo': 'prod-poa', 'prod-dir': 'prod-poa', 'prod-bundle-all': 'prod-poa' }[guide.relatedProductId] || guide.relatedProductId;
  const prod = DIGITAL_PRODUCTS[mappedId] || DIGITAL_PRODUCTS['prod-poa'];
  const priceLabel = '$' + Math.round(prod.priceCents / 100).toLocaleString('en-US') + (prod.mode === 'subscription' ? '/mo' : '');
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
          { '@type': 'ListItem', position: 2, name: guide.category, item: `${SITE_URL}/#pricing` },
          { '@type': 'ListItem', position: 3, name: guide.title, item: `${SITE_URL}${canonicalPath}` }
        ]
      }
    ]
  };

  const bodyHtml = `
    <div class="crumbs"><a href="/">Home</a> &rsaquo; <a href="/#pricing">Seller Guides</a> &rsaquo; ${escapeHtml(guide.category)}</div>
    <span class="eyebrow">${escapeHtml(guide.category)}</span>
    <h1>${escapeHtml(guide.title)}</h1>
    <p class="lead">${escapeHtml(guide.summary)}</p>
    <div class="trust-bar"><strong>Operator-verified playbook:</strong> Written by ${BRAND_NAME}, ${BRAND_TAGLINE} (27 combined years on Amazon). Need hands-on help? <a href="/services/amazon-section-3-reinstatement">Section 3 appeals</a> · <a href="/services/amazon-account-health-appeal">Account Health</a> · <a href="/services/amazon-brand-ungating">Brand ungating ($199 per brand)</a>.</div>
    <section class="card">
      <h2 style="margin-top:0">Step-by-Step Resolution Checklist</h2>
      <ol class="steps">
        ${(guide.steps || []).map((step, i) => `<li><span class="step-num">${i + 1}</span><span>${escapeHtml(step)}</span></li>`).join('')}
      </ol>
    </section>
    ${leadMagnetHtml(canonicalPath, guide.title, `${SITE_URL}${canonicalPath}`)}
    <section class="cta-box">
      <div style="max-width:560px">
        <div style="font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:#8be4e0;font-weight:700">If you want help with this</div>
        <h3 style="color:#fff;font-size:1.3rem;margin:4px 0">${escapeHtml(prod.name)} — ${priceLabel}</h3>
        <p>${escapeHtml(prod.desc)}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button id="buyNowBtn" type="button" class="btn btn-primary">Checkout — ${priceLabel}</button>
        <a href="/#pricing" class="btn btn-ghost">Get Help With Your Case</a>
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
          else { btn.disabled = false; btn.textContent = 'Checkout — ${priceLabel}'; }
        } catch {
          btn.disabled = false;
          btn.textContent = 'Checkout — ${priceLabel}';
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
  const cancelPath = items.some(i => i.id === 'sub-ai-pro') ? '/ai-hub?checkout=canceled' : '/?checkout=canceled';
  params.append('cancel_url', `${SITE_URL}${cancelPath}`);
  params.append('allow_promotion_codes', 'true');
  // Dynamic payment methods: do NOT set payment_method_types[]. Listing only
  // 'card' would hide wallets and BNPL. Methods shown are those enabled in the
  // Stripe Dashboard for this account, plus what the customer's device/country supports.
  // Apple Pay / Google Pay / Link appear on Stripe-hosted Checkout when enabled.
  // Enable in Dashboard: Cash App Pay, Klarna, Afterpay, Affirm, ACH (US bank), PayPal.
  // TODO(owner): confirm BNPL and ACH are toggled on; Apple Pay domain verification is
  // only required if we later collect Apple Pay on our own domain (Payment Element).
  params.append('billing_address_collection', 'required');
  if (!hasSub) params.append('submit_type', 'pay');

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
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  if (proto === 'http' && /accounthealthappeals?\.com$/.test(cleanHost)) {
    res.writeHead(301, { Location: `https://accounthealthappeals.com${req.url}` });
    return res.end();
  }
  if (
    cleanHost === 'www.accounthealthappeals.com' ||
    cleanHost === 'accounthealthappeal.com' ||
    cleanHost === 'www.accounthealthappeal.com'
  ) {
    res.writeHead(301, { Location: `${SITE_URL}${req.url}` });
    return res.end();
  }

  enhanceResponse(req, res);
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathnameRaw = urlObj.pathname;
  if (pathnameRaw.length > 1 && pathnameRaw.endsWith('/')) {
    res.writeHead(301, { Location: `${SITE_URL}${pathnameRaw.replace(/\/+$/, '')}${urlObj.search}` });
    return res.end();
  }
  const pathname = pathnameRaw;
  const lowerPath = pathname.toLowerCase();
  const KNOWN_LOWER = new Set(['/ai-hub','/ai-accelerator','/scanner','/decoder','/partners','/terms','/privacy','/compare','/blog','/checklist','/sitemap.xml','/robots.txt','/llms.txt','/rss.xml','/refund','/refunds','/pricing','/about','/contact','/faq']);
  const serviceSlug = pathname.startsWith('/services/') ? pathname.slice(10).toLowerCase() : '';
  if (pathname !== lowerPath && (KNOWN_LOWER.has(lowerPath) || (serviceSlug && SERVICE_PAGES[serviceSlug]))) {
    res.writeHead(301, { Location: `${SITE_URL}${serviceSlug ? '/services/' + serviceSlug : lowerPath}${urlObj.search}` });
    return res.end();
  }
  const isRead = req.method === 'GET' || req.method === 'HEAD';

  if (pathname === '/api/payment-methods' && isRead) {
    return sendJson(res, 200, {
      stripeConfigured: Boolean(STRIPE_KEY),
      paypalConfigured: Boolean(PAYPAL_ME_URL),
      paypalMeUrl: PAYPAL_ME_URL || null,
      methods: ['Card', 'Apple Pay', 'Google Pay', 'Link', 'Cash App Pay', 'Klarna', 'Afterpay', 'Affirm', 'US bank account (ACH)', 'PayPal'],
      methodsNote: 'Card, and usually Apple Pay, Google Pay and Link, appear on Stripe Checkout when those methods are on in the Stripe Dashboard. Cash App Pay, Klarna, Afterpay, Affirm, ACH and PayPal must be enabled (and in some cases approved) in the Dashboard. PayPal.me is a separate optional link if PAYPAL_ME_URL is set. Zelle and Venmo are not in this checkout.'
    });
  }

  if ((pathname === '/api/health' || pathname === '/health') && isRead) {
    if (req.method === 'HEAD') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end();
    }
    return sendJson(res, 200, {
      status: 'ok',
      brand: BRAND_NAME + ' — ' + BRAND_TAGLINE,
      canonicalSiteUrl: SITE_URL,
      stripeConfigured: Boolean(STRIPE_KEY),
      paypalConfigured: Boolean(PAYPAL_ME_URL),
      guidesCount: readJson(GUIDES_FILE, []).length,
      blogPostsCount: readJson(BLOG_FILE, []).length,
      servicePagesCount: Object.keys(SERVICE_PAGES).length,
      downloadsBundled: ALLOWED_PDFS.size
    });
  }

  if (pathname === '/robots.txt' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end([
      'User-agent: *',
      'Allow: /',
      'Disallow: /downloads',
      'Disallow: /growth-studio',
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

  if (pathname === '/llms.txt' && isRead) {
    const guides = readJson(GUIDES_FILE, []);
    const posts = readJson(BLOG_FILE, []);
    const lines = [
      '# ' + BRAND_NAME + ' — ' + BRAND_TAGLINE,
      '> Operator-led Amazon account health appeals, Section 3 help, brand ungating ($199 per brand), ASIN and Buy Box recovery ($549), and a $69 DIY POA Kit. 27 combined years on Amazon. ' + HOURS_LINE + ' Email ' + SUPPORT_EMAIL + '.',
      '',
      '## Commercial Service Pages',
      ...Object.values(SERVICE_PAGES).map(s => `- [${s.title}](${SITE_URL}/services/${s.slug}): ${s.priceRange} (${s.turnaround})`),
      `- [Transparent Competitor Pricing Comparison](${SITE_URL}/compare)`,
      `- [Free Amazon AI Skills Hub & Private CSV Analyzers](${SITE_URL}/ai-hub): 42 free ready-made AI skills for ChatGPT, Claude & Gemini, private in-browser PPC Search Term and Business Report analyzers, plus optional $149/mo Pro Command Center with self-hosted Amazon Seller MCP kit`,
      `- [Free Amazon Listing Risk Scanner & POA Studio](${SITE_URL}/scanner): installable PWA for checking listing policy triggers and FBA margins`,
      `- [Free Amazon Suspension Notice Decoder](${SITE_URL}/decoder): paste a notice, get a plain-English explanation and next steps`,
      `- [Partner Referral Program](${SITE_URL}/partners)`,
      `- [Free Amazon suspension first-aid checklist](${SITE_URL}/checklist)`,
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

  if (pathname === '/sitemap.xml' && isRead) {
    const guides = readJson(GUIDES_FILE, []);
    const posts = readJson(BLOG_FILE, []);
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      `<url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      `<url><loc>${SITE_URL}/ai-hub</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.95</priority></url>`,
      `<url><loc>${SITE_URL}/scanner</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${SITE_URL}/compare</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${SITE_URL}/privacy</loc><lastmod>${today}</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>`,
      `<url><loc>${SITE_URL}/terms</loc><lastmod>${today}</lastmod><changefreq>yearly</changefreq><priority>0.4</priority></url>`,
      `<url><loc>${SITE_URL}/decoder</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${SITE_URL}/partners</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
      `<url><loc>${SITE_URL}/checklist</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
      `<url><loc>${SITE_URL}/blog</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      ...Object.keys(SERVICE_PAGES).map(s => `<url><loc>${SITE_URL}/services/${s}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.95</priority></url>`),
      ...posts.map(p => `<url><loc>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</loc><lastmod>${p.updatedAt || today}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>`),
      ...guides.map(g => `<url><loc>${SITE_URL}/guides/${encodeURIComponent(g.slug)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`)
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(xml);
  }

  if (pathname === '/rss.xml' && isRead) {
    const posts = readJson(BLOG_FILE, []);
    const items = posts.map(p => `
      <item>
        <title>${escapeHtml(p.title)}</title>
        <link>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</link>
        <guid>${SITE_URL}/blog/${encodeURIComponent(p.slug)}</guid>
        <description>${escapeHtml(p.excerpt)}</description>
      </item>`).join('');
    const rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${escapeHtml(BRAND_NAME)} Blog</title><link>${SITE_URL}/blog</link><description>Amazon account health and appeal articles from ${escapeHtml(BRAND_NAME)}, ${escapeHtml(BRAND_TAGLINE)}.</description>${items}</channel></rss>`;
    res.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(rss);
  }

  if (pathname === '/decoder' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(pages.renderDecoderPage({ renderLayout, SITE_URL }));
  }

  if (pathname === '/partners' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(pages.renderPartnersPage({ renderLayout, SITE_URL }));
  }

  if (pathname === '/checklist' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(pages.renderChecklistPage({ renderLayout, SITE_URL }));
  }

  if ((pathname === '/refund' || pathname === '/refunds') && isRead) {
    res.writeHead(301, { Location: `${SITE_URL}/terms#refunds` });
    return res.end();
  }
  if (pathname === '/pricing' && isRead) {
    res.writeHead(301, { Location: `${SITE_URL}/#pricing` });
    return res.end();
  }
  if (pathname === '/about' && isRead) {
    res.writeHead(301, { Location: `${SITE_URL}/#about` });
    return res.end();
  }
  if (pathname === '/contact' && isRead) {
    res.writeHead(301, { Location: `${SITE_URL}/#review` });
    return res.end();
  }
  if (pathname === '/faq' && isRead) {
    res.writeHead(301, { Location: `${SITE_URL}/#faq` });
    return res.end();
  }
  if (pathname === '/privacy' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(renderPrivacyPage());
  }
  if (pathname === '/terms' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(renderTermsPage());
  }

  if (pathname === '/compare' && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderComparePage());
  }

  if (pathname.startsWith('/services/') && isRead) {
    const slug = decodeURIComponent(pathname.replace(/^\/services\//, '').replace(/\/$/, ''));
    const svc = SERVICE_PAGES[slug];
    if (!svc) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' });
      return res.end(notFoundPage());
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderServicePage(svc, readJson(GUIDES_FILE, [])));
  }

  if ((pathname === '/blog' || pathname === '/blog/') && isRead) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderBlogIndex(readJson(BLOG_FILE, [])));
  }

  if (pathname.startsWith('/blog/') && isRead) {
    const slug = decodeURIComponent(pathname.replace(/^\/blog\//, '').replace(/\/$/, ''));
    const posts = readJson(BLOG_FILE, []);
    const post = posts.find(p => p.slug === slug);
    if (!post) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(notFoundPage());
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
    return res.end(renderBlogPost(post, posts));
  }

  if (pathname.startsWith('/guides/') && isRead) {
    const slug = decodeURIComponent(pathname.replace(/^\/guides\//, '').replace(/\/$/, ''));
    const guides = readJson(GUIDES_FILE, []);
    const guide = guides.find(g => g.slug === slug);
    if (!guide) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(notFoundPage());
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

  if (pathname === '/api/seo/scorecard' && isRead) {
    const guides = readJson(GUIDES_FILE, []);
    const posts = readJson(BLOG_FILE, []);
    return sendJson(res, 200, seoEngine.getScorecard(guides, posts, Object.keys(SERVICE_PAGES)));
  }

  if (pathname === '/api/blog' && isRead) {
    return sendJson(res, 200, { posts: readJson(BLOG_FILE, []) });
  }

  if (pathname === '/api/blog' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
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

  if (pathname === '/downloads' && isRead) {
    const itemsParam = urlObj.searchParams.get('items') || '';
    const itemIds = itemsParam.split(',').map(s => s.trim()).filter(Boolean);
    const sessionId = urlObj.searchParams.get('session_id') || '';
    let verifiedMode = 'preview';
    if (STRIPE_KEY && !(await isPaidSession(sessionId))) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
      return res.end(renderLayout({
        title: 'Downloads unlock after checkout',
        description: 'Downloads unlock after a completed checkout.',
        canonicalPath: '/downloads',
        robots: 'noindex, nofollow',
        jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Downloads' },
        bodyHtml: '<div class="card"><h1>Downloads unlock after checkout</h1><p class="lead">We could not verify a completed payment for this link. If you just paid, wait a few seconds and refresh. Otherwise head back to the <a href="/#pricing">plans</a> or email <a href="mailto:help@accounthealthappeals.com">help@accounthealthappeals.com</a> and we will sort it out.</p></div>',
        ogType: 'website'
      }));
    }
    if (false) {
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
    return res.end(renderDownloadsPage(itemIds, STRIPE_KEY ? 'stripe' : verifiedMode, sessionId));
  }

  if (pathname.startsWith('/api/download/') && isRead) {
    if (STRIPE_KEY && !(await isPaidSession(urlObj.searchParams.get('session_id') || ''))) {
      res.writeHead(402, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('Payment required. Downloads unlock after checkout.');
    }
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
    const mime = filename.toLowerCase().endsWith('.zip') ? 'application/zip' : 'application/pdf';
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Disposition': `attachment; filename="${filename}"`
    });
    return fs.createReadStream(fullPath).pipe(res);
  }

  if (pathname === '/api/guides' && isRead) {
    return sendJson(res, 200, { guides: readJson(GUIDES_FILE, []) });
  }

  if (pathname === '/api/guides' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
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


  if ((pathname === '/growth-studio' || pathname === '/growth-studio.html') && isRead) {
    const p = path.join(PUBLIC_DIR, 'growth-studio.html');
    if (fs.existsSync(p)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
      return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(p));
    }
  }

  if (pathname === '/api/growth/overview' && isRead) {
    if (!isAdmin(req)) return denyAdmin(res);
    const blogPosts = readJson(BLOG_FILE, []);
    const queue = growthEngine.loadQueue(SITE_URL, blogPosts);
    const drip = growthEngine.getDripStatus(blogPosts);
    const xCfg = growthEngine.getXConfig();
    return sendJson(res, 200, {
      queue,
      drip,
      xApi: { configured: xCfg.configured, autoPostEnabled: xCfg.autoPostEnabled }
    });
  }

  if (pathname === '/api/growth/queue' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
    try {
      const body = await parseBody(req);
      if (!String(body.text || '').trim()) return sendJson(res, 400, { error: 'Post text is required.' });
      const item = growthEngine.addCustomPost(body);
      return sendJson(res, 201, { item });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/growth/sync' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
    const blogPosts = readJson(BLOG_FILE, []);
    const result = growthEngine.syncQueueWithBlogs(SITE_URL, blogPosts);
    return sendJson(res, 200, result);
  }

  if (pathname === '/api/growth/status' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
    try {
      const body = await parseBody(req);
      const item = growthEngine.updatePostStatus(body.id, body.status === 'published' ? 'published' : 'draft');
      if (!item) return sendJson(res, 404, { error: 'Post not found.' });
      return sendJson(res, 200, { item });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/growth/publish-x' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
    try {
      const body = await parseBody(req);
      const blogPosts = readJson(BLOG_FILE, []);
      const queue = growthEngine.loadQueue(SITE_URL, blogPosts);
      const item = queue.find(q => q.id === body.id);
      const textToPost = item ? item.text.split(/\n\n2\//)[0] : String(body.text || '').trim();
      if (!textToPost) return sendJson(res, 400, { error: 'No post text provided.' });
      const published = await growthEngine.publishTweetToX(textToPost);
      if (item) growthEngine.updatePostStatus(item.id, 'published', published.url);
      return sendJson(res, 200, { published });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/growth/publish-next-blog' && req.method === 'POST') {
    if (!isAdmin(req)) return denyAdmin(res);
    const result = growthEngine.publishNextDripBlog(BLOG_FILE, SITE_URL);
    return sendJson(res, 200, result);
  }

  if (pathname === '/api/leads' && isRead) {
    if (!isAdmin(req)) return denyAdmin(res);
    return sendJson(res, 200, { leads: readJson(LEADS_FILE, []) });
  }

  if ((pathname === '/api/leads' || pathname === '/api/intake') && req.method === 'POST') {
    if (rateLimited(req, 'lead', 8, 3600000)) return sendJson(res, 429, { error: 'Too many requests. Please try again later.' });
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
        tag: body.tag === 'ai-hub' || body.source === '/ai-hub' ? 'ai-hub' : (body.tag === 'lead-magnet' ? 'lead-magnet' : (body.type === 'partner' ? 'partner' : (body.source === 'decoder' ? 'decoder' : 'case'))),
        status: String(body.status || 'New'),
        createdAt: new Date().toISOString(),
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      };
      if (String(body.website || '').trim()) return sendJson(res, 201, { status: 'success' });
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { error: 'A valid email is required.' });
      leads.unshift(lead);
      writeJson(LEADS_FILE, leads);
      sendLeadAlert(lead);
      return sendJson(res, 201, { status: 'success', caseId: lead.id });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith('/api/leads/') && req.method === 'DELETE') {
    if (!isAdmin(req)) return denyAdmin(res);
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

  const STATIC = { '/og-image.jpg': 'image/jpeg', '/brand-mark.jpg': 'image/jpeg', '/hero-locked.webp': 'image/webp', '/hero-free.webp': 'image/webp', '/blog-eggs-basket.webp': 'image/webp', '/pay.js': 'text/javascript; charset=utf-8', '/scanner-manifest.json': 'application/manifest+json; charset=utf-8', '/icons/icon-32.png': 'image/png', '/icons/icon-192.png': 'image/png', '/icons/icon-512.png': 'image/png', '/apple-touch-icon.png': 'image/png', '/favicon.ico': 'image/x-icon', '/tailwind.css': 'text/css; charset=utf-8' };
  if (pathname === '/ai-accelerator' && isRead) {
    res.writeHead(301, { Location: `${SITE_URL}/ai-hub${urlObj.search}` });
    return res.end();
  }
  if ((pathname === '/ai-hub' || pathname === '/ai-hub.html') && isRead) {
    const p = path.join(PUBLIC_DIR, 'ai-hub.html');
    if (fs.existsSync(p)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(p));
    }
  }
  if ((pathname === '/scanner' || pathname === '/scanner.html') && isRead) {
    const p = path.join(PUBLIC_DIR, 'scanner.html');
    if (fs.existsSync(p)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(p));
    }
  }
  if (pathname === '/scanner-sw.js' && isRead) {
    const p = path.join(PUBLIC_DIR, 'scanner-sw.js');
    if (fs.existsSync(p)) {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(p));
    }
  }
  if (STATIC[pathname] && isRead) {
    const p = path.join(PUBLIC_DIR, pathname.slice(1));
    if (fs.existsSync(p)) {
      res.writeHead(200, { 'Content-Type': STATIC[pathname], 'Cache-Control': 'public, max-age=2592000, immutable' });
      return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(p));
    }
  }

  if ((pathname === '/mascot-luna-bear.png' || pathname === '/mascot-stbernard.png') && isRead) {
    const imgPath = path.join(PUBLIC_DIR, 'mascot-luna-bear.png');
    if (fs.existsSync(imgPath)) {
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(imgPath).pipe(res);
    }
    res.writeHead(404);
    return res.end('Not found');
  }

  if (pathname === '/tulum-bg.jpg' && isRead) {
    const imgPath = path.join(PUBLIC_DIR, 'tulum-bg.jpg');
    if (fs.existsSync(imgPath)) {
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=604800' });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(imgPath).pipe(res);
    }
    res.writeHead(404);
    return res.end('Not found');
  }

  if (pathname === '/favicon.svg' && isRead) {
    res.writeHead(301, { Location: '/favicon.ico' });
    return res.end();
  }

  if (pathname === '/' || pathname === '/index.html') {
    const indexFile = path.join(PUBLIC_DIR, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
    if (req.method === 'HEAD') return res.end();
    return res.end(fs.readFileSync(indexFile, 'utf8'));
  }

  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' });
  res.end(req.method === 'HEAD' ? undefined : notFoundPage());
});

server.listen(PORT, () => {
  console.log(`AccountHealthAppeals.com server listening on port ${PORT}`);
});
