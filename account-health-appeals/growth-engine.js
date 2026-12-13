const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const QUEUE_FILE = path.join(DATA_DIR, 'social-queue.json');
const DRIP_STATE_FILE = path.join(DATA_DIR, 'blog-drip-state.json');

// Evergreen seller-advice blog articles ready to drip-publish to /blog
const BLOG_DRIP_BANK = [
  {
    id: 'blog-drip-fba-dimensions',
    slug: 'amazon-fba-dimension-overcharges-reimbursement-guide',
    title: 'Amazon FBA Dimension Overcharges: How to Catch Cubiscan Errors and Recover Fees',
    metaDescription: 'A tiny 0.2-inch Cubiscan error can push your SKU into a higher FBA size tier and quietly drain hundreds per month. Here is how to audit dimensions and file clean reimbursement cases.',
    category: 'Profit & FBA Fees',
    readTime: '6 min read',
    author: 'Lee Garr & Team — 27 Combined Years on Amazon',
    relatedServiceSlug: 'amazon-asin-suppression-recovery',
    relatedProductId: 'sub-ai-pro',
    keywords: ['Amazon FBA dimension overcharge', 'Cubiscan re-measurement', 'FBA fee reimbursement', 'Amazon seller profit audit'],
    excerpt: 'A single 0.2-inch Cubiscan measurement slip can bump a fast-moving SKU into a pricier FBA tier for months. Here is the exact 10-minute audit to spot overcharges and get fees refunded.',
    tldr: [
      'Compare your actual packaged dimensions against Seller Central’s Fee Preview report once a quarter—especially on top-20 SKUs.',
      'Dimensional weight and half-inch tier cliffs can silently add $0.80–$3.50+ per unit in extra fulfillment fees.',
      'Submit single-SKU re-measurement requests with clear photos on a calibrated scale and ruler, then claim retroactive adjustments.'
    ],
    cta: {
      headline: 'Run our free FBA Margin & AI Fee Audit skills right now',
      text: 'Use our free Breakeven TACoS calculator and 42 Amazon AI skills on /ai-hub—or upgrade to AI Command Center Pro ($149/mo) for live 1-on-1 setup and our self-hosted Seller MCP kit.',
      buyId: 'sub-ai-pro',
      buyLabel: 'Start AI Pro — $149/mo'
    },
    sections: [
      {
        heading: 'Why FBA Fee Tier Cliffs Quietly Erode Profit',
        paragraphs: [
          'Most sellers watch ACoS every week but rarely audit the physical dimensions Amazon’s warehouse scanners have on file. When a polybag shifts on a conveyor or a box flap pops up during Cubiscan intake, Amazon updates your billed size tier automatically.',
          'Because FBA fulfillment fees jump in steep steps—not smooth pennies—a 0.3-inch error on a 500-unit/month SKU can silently drain $600 to $1,500+ over a single quarter.'
        ]
      },
      {
        heading: 'The 10-Minute FBA Dimension Audit Workflow',
        paragraphs: ['Run this quick check on your top revenue SKUs before touching ad bids:'],
        bullets: [
          'Download the FBA Fee Preview report from Seller Central Reports > Fulfillment.',
          'Sort by highest monthly unit velocity and compare Amazon’s longest/median/shortest side and unit weight against your actual warehouse specs.',
          'Flag every SKU sitting within 0.5 inches or 2 ounces of a tier boundary—those are your highest-ROI re-measurement wins.',
          'Open a concise, single-SKU Seller Support re-measurement request (max 20 re-measurements per month per account) and include photos showing all three sides with a ruler.'
        ]
      },
      {
        heading: 'Automate the Audit With Our Free AI Skill',
        paragraphs: [
          'Inside our Free Amazon AI Hub (/ai-hub), grab the "FBA Dimension Overcharge & Cubiscan Claim Finder" skill, paste your actual specs next to your Fee Preview rows, and let ChatGPT, Claude, or Gemini calculate the 90-day overcharge and draft your exact Seller Support ticket.'
        ]
      }
    ],
    faqs: [
      { q: 'How far back will Amazon reimburse FBA fee overcharges?', a: 'Typically up to 90 days after a confirmed re-measurement, provided the SKU dimensions did not legitimately change due to new packaging.' },
      { q: 'Do I need paid software to check FBA fee overcharges?', a: 'No. You can download your Fee Preview CSV straight from Seller Central and run our free AI skill and margin calculator on AccountHealthAppeals.com/ai-hub.' }
    ]
  },
  {
    id: 'blog-drip-variations',
    slug: 'fix-broken-amazon-parent-child-variations-without-losing-reviews',
    title: 'How to Re-Parent Separated Amazon Variations Without Losing Reviews or FBA Stock',
    metaDescription: 'Separated child ASINs split your reviews and wreck conversion rates. Follow this PartialUpdate Add-New-Variant flat-file checklist to merge families safely.',
    category: 'Catalog & Variations',
    readTime: '7 min read',
    author: 'Lee Garr & Team — 27 Combined Years on Amazon',
    relatedServiceSlug: 'amazon-asin-suppression-recovery',
    relatedProductId: 'svc-asin',
    keywords: ['Amazon parent child variation split', 'fix separated Amazon variations', 'PartialUpdate flat file', 'reparent child ASIN'],
    excerpt: 'When Amazon splits your color or size variations apart, reviews fragment and ad conversion drops overnight. Here is how to safely re-attach child ASINs using PartialUpdate without risking live inventory.',
    tldr: [
      'Never use full Update or delete live FBA SKUs when fixing variations—always use PartialUpdate with existing SKUs intact.',
      'Confirm every child ASIN shares the exact same product type, brand formatting, and legitimate variation theme (such as SIZE/COLOR).',
      'Keep multipacks, women’s vs. unisex silhouettes, and different garment styles out of the same parent to avoid variation-abuse flags.'
    ],
    cta: {
      headline: 'Stuck with catalog merge errors or suppressed ASINs?',
      text: 'Try our free Flat-File Error Debugger and Variation Auditor skills on /ai-hub, or ask the team to recover suppressed or split ASINs for a flat $549.',
      buyId: 'svc-asin',
      buyLabel: 'ASIN Recovery — $549'
    },
    sections: [
      {
        heading: 'Why Variations Break—and Why Deleting SKUs Backfires',
        paragraphs: [
          'Amazon’s catalog bots routinely split child ASINs when a size attribute fails normalization, another seller contributes a conflicting browse node, or a brand-name capitalization mismatch creeps in.',
          'Many sellers panic and delete the child SKU to rebuild it. On FBA listings, deleting a live SKU can strand inventory and disrupt sales history. Instead, keep every SKU intact and re-link via Seller Central’s Add New Variant template set to PartialUpdate.'
        ]
      },
      {
        heading: 'Safe Variation Re-Parenting Checklist',
        paragraphs: ['Verify these five checkpoints before uploading your flat file:'],
        bullets: [
          'Use the exact category template matching the parent’s Product Type (for example, SHIRT vs. SWEATSHIRT—never mix templates).',
          'Set Update/Delete to PartialUpdate on child rows so Amazon preserves existing titles, bullets, and FBA fulfillment settings.',
          'Verify Parentage = child, Relationship Type = Variation, Parent SKU = exact seller-owned parent SKU, and Variation Theme matches the parent verbatim.',
          'Check Processing Reports immediately for error codes 8016, 8541, or 8560—each points to a specific attribute mismatch you can fix in minutes.'
        ]
      }
    ],
    faqs: [
      { q: 'Will merging separated variations violate Amazon policy?', a: 'Merging genuinely identical products that differ only by valid theme attributes (like size and color) is allowed. Never merge unrelated products or multipacks into a single-unit parent just to pool reviews.' }
    ]
  },
  {
    id: 'blog-drip-rufus-seo',
    slug: 'optimize-amazon-listings-for-rufus-ai-search-without-policy-triggers',
    title: 'Optimizing Amazon Listings for Rufus AI Search Without Triggering Policy Bots',
    metaDescription: 'Amazon Rufus answers buyer questions directly from your bullets, A+ copy, and reviews. Learn how to write natural, high-converting copy that stays 100% safe from pesticide and FDA takedown bots.',
    category: 'Listing SEO & Compliance',
    readTime: '6 min read',
    author: 'Lee Garr & Team — 27 Combined Years on Amazon',
    relatedServiceSlug: 'amazon-account-health-appeal',
    relatedProductId: 'sub-ai-pro',
    keywords: ['Amazon Rufus SEO', 'Amazon listing optimization AI', 'restricted words Amazon listing', 'Amazon listing risk scanner'],
    excerpt: 'Keyword-stuffed titles no longer win on their own. Rufus reads your listing like a human buyer—while Amazon’s compliance bots still scan every word for restricted claims. Here is how to win both.',
    tldr: [
      'Write bullets that directly answer real buyer questions (fit, sizing, materials, compatibility, care) so Rufus recommends your ASIN.',
      'Scrub hidden bot triggers like "antibacterial," "mold-resistant," "treats," or "100% guaranteed" before publishing any AI-written copy.',
      'Run every revised draft through our free Listing Risk Scanner (/scanner) before pasting it into Seller Central.'
    ],
    cta: {
      headline: 'Want our Rufus Listing Rewriter + 41 other Amazon AI skills free?',
      text: 'Grab all 42 skills free at /ai-hub, or join AI Command Center Pro ($149/mo) for live 1-on-1 setup and weekly operator teardowns.',
      buyId: 'sub-ai-pro',
      buyLabel: 'Start AI Pro — $149/mo'
    },
    sections: [
      {
        heading: 'What Changed With Amazon Rufus AI Search',
        paragraphs: [
          'Shoppers on mobile increasingly ask conversational questions like "Is this heavyweight cotton shirt pre-shrunk?" or "Does this fit wide calves?" Rufus pulls answers from your structured attributes, bullet points, A+ copy, and customer reviews.',
          'Listings stuffed with repetitive keyword fragments lose out to clear, specific product copy that states real dimensions, materials, and use-cases plainly.'
        ]
      },
      {
        heading: 'The Hidden Trap: AI Copywriters Accidentally Trigger Takedown Bots',
        paragraphs: [
          'Generic ChatGPT prompts love adding words like "antimicrobial," "prevents odor," "clinically proven," or "BPA-free medical grade." On Amazon, a single word can trigger an instant Pesticide or FDA Restricted Product removal.',
          'Always pair your AI listing rewriter with a strict compliance scrub—and check the final text inside AccountHealthAppeals.com/scanner before hitting Save in Seller Central.'
        ]
      }
    ],
    faqs: [
      { q: 'Can AI-written Amazon listings get my ASIN suppressed?', a: 'Yes, if the AI invents restricted health, pesticide, safety, or guarantee claims. Always review and run AI copy through a restricted-word scanner before uploading.' }
    ]
  }
];

function readJsonSafe(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonSafe(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function buildSeedQueue(siteUrl, blogPosts) {
  const base = (siteUrl || 'https://accounthealthappeals.com').replace(/\/$/, '');
  const posts = [
    {
      id: 'x-ai-hub-launch-1',
      channel: 'X (Twitter)',
      format: 'Single Post',
      status: 'draft',
      topic: 'Free AI Hub vs $347/mo',
      createdAt: '2026-12-13',
      text: `Amazon sellers shouldn't have to pay $347/month just to get good ChatGPT & Claude prompts.\n\nWe put 42 ready-made Amazon AI skills (PPC, SEO, FBA fees, inventory, variations & Account Health) + private in-browser CSV analyzers online for FREE:\n${base}/ai-hub?utm_source=x&utm_medium=social&utm_campaign=ai-hub`
    },
    {
      id: 'x-ppc-bleeder-2',
      channel: 'X (Twitter)',
      format: 'Single Post',
      status: 'draft',
      topic: 'Free PPC Wasted Spend CSV Tool',
      createdAt: '2026-12-13',
      text: `Quick 3-minute Amazon PPC check:\n\n1. Export your 30-day Search Term Report\n2. Filter for 8+ clicks and 0 orders\n3. Total that Spend column\n\nMost 6- and 7-figure accounts find $500–$1,500/mo leaking right there. We built a 100% private in-browser tool to spot it in 10 seconds (zero upload):\n${base}/ai-hub?utm_source=x&utm_medium=social&utm_campaign=ppc-csv#analyzers`
    },
    {
      id: 'x-thread-section3-3',
      channel: 'X (Twitter)',
      format: '3-Tweet Thread',
      status: 'draft',
      topic: 'Section 3 Survival Advice',
      createdAt: '2026-12-13',
      text: `1/ Got hit with an Amazon Section 3 deactivation? Stop before you click "Submit Appeal."\n\nThe #1 reason sellers get stuck in auto-reject loops is rushing an emotional reply or uploading retail receipts.\n\n2/ Before sending anything, audit 4 things:\n- Exact trigger phrase in your notice\n- 365-day supplier invoices matching your legal name/address character-for-character\n- Unit quantities covering 365-day sales\n- Clean 1–2 page Root Cause / Corrective / Preventive POA\n\n3/ Paste your notice into our free plain-English Notice Decoder first (no signup needed):\n${base}/decoder?utm_source=x&utm_medium=social&utm_campaign=decoder`
    },
    {
      id: 'x-listing-bot-4',
      channel: 'X (Twitter)',
      format: 'Single Post',
      status: 'draft',
      topic: 'AI Copy & Pesticide Bot Trap',
      createdAt: '2026-12-13',
      text: `Heads up for Amazon sellers using ChatGPT or Claude to rewrite listings:\n\nOne stray word like "antibacterial", "mold-resistant", or "prevents odor" can trigger Amazon's automated pesticide bot and suppress your ASIN overnight.\n\nScan your copy free before you hit Save:\n${base}/scanner?utm_source=x&utm_medium=social&utm_campaign=scanner`
    },
    {
      id: 'x-mcp-half-price-5',
      channel: 'X (Twitter)',
      format: 'Single Post',
      status: 'draft',
      topic: 'Self-Hosted Amazon MCP',
      createdAt: '2026-12-13',
      text: `Why hand your Seller Central API keys to a $347/mo agency server when you can run your own local Amazon MCP on your own computer?\n\nOur free AI Hub gives you 42 skills + CSV analyzers at $0 — and Pro ($149/mo) includes our self-hosted SP-API + Ads MCP Starter Kit + 1-on-1 setup:\n${base}/ai-hub?utm_source=x&utm_medium=social&utm_campaign=mcp-pro#pro`
    },
    {
      id: 'x-tacos-math-6',
      channel: 'X (Twitter)',
      format: 'Single Post',
      status: 'draft',
      topic: 'Breakeven TACoS Math',
      createdAt: '2026-12-13',
      text: `Uncomfortable Amazon truth: a 22% ACoS can still lose money if your FBA fulfillment fee just jumped a size tier.\n\nAlways calculate your true Breakeven ACoS after referral fee, FBA fee, storage, and returns before scaling bids.\n\nFree calculator + AI profit prompt here:\n${base}/ai-hub?utm_source=x&utm_medium=social&utm_campaign=tacos#analyzers`
    },
    {
      id: 'fb-seller-group-7',
      channel: 'Facebook / LinkedIn Group',
      format: 'Value-First Post',
      status: 'draft',
      topic: 'Free 42 Amazon AI Skills Share',
      createdAt: '2026-12-13',
      text: `Quick resource for anyone running an Amazon store with ChatGPT, Claude, or Gemini:\n\nWe kept seeing sellers getting pitched $347/month just to access pre-written Amazon prompts. So we put 42 operator-built Amazon AI skills (PPC bleeder audits, Rufus SEO, FBA dimension claims, variation flat-file debugging, restock planning, and Account Health/Section 3 defense) + 100% local in-browser Search Term & Business Report CSV analyzers online completely free.\n\nNothing gets uploaded to any server—it runs right in your browser. Happy to share the link if anyone wants to test it or suggest a skill we should add next: ${base}/ai-hub?utm_source=community&utm_medium=social&utm_campaign=ai-hub`
    },
    {
      id: 'reddit-advice-template-8',
      channel: 'Reddit (Value-First Reply)',
      format: 'Helpful Reply Template',
      status: 'draft',
      topic: 'PPC / Account Health Helper',
      createdAt: '2026-12-13',
      text: `[Value-first comment — no spammy link drop unless asked]\n\nBefore paying an agency or $300+/mo software, export your last 30 days of Sponsored Products Search Term data and sort by Spend where Orders = 0 and Clicks >= 8. Negating just the top 15–20 zero-order bleeders and trimming bids on terms above your breakeven ACoS usually cuts 15–25% of wasted spend in week one. If you want a structured prompt for Claude/ChatGPT to audit it cleanly (or a local browser CSV parser so you don't have to build pivot tables), happy to share the free checklist we use.`
    }
  ];

  // Auto-generate X posts for the newest blog articles
  (blogPosts || []).slice(0, 4).forEach(p => {
    const url = `${base}/blog/${encodeURIComponent(p.slug)}?utm_source=x&utm_medium=social&utm_campaign=blog`;
    const firstBullet = Array.isArray(p.tldr) && p.tldr[0] ? p.tldr[0] : (p.excerpt || '').slice(0, 140);
    posts.push({
      id: `x-blog-${p.slug.slice(0, 36)}`,
      channel: 'X (Twitter)',
      format: 'Blog Promo Post',
      status: 'draft',
      topic: p.category || 'Blog Advice',
      blogSlug: p.slug,
      createdAt: p.publishedAt || new Date().toISOString().slice(0, 10),
      text: `${p.title}\n\nKey takeaway: ${firstBullet}\n\nFull operator guide (free):\n${url}`.slice(0, 275)
    });
  });

  return posts;
}

function loadQueue(siteUrl, blogPosts) {
  let queue = readJsonSafe(QUEUE_FILE, null);
  if (!Array.isArray(queue) || !queue.length) {
    queue = buildSeedQueue(siteUrl, blogPosts);
    writeJsonSafe(QUEUE_FILE, queue);
  }
  return queue;
}

function syncQueueWithBlogs(siteUrl, blogPosts) {
  const queue = loadQueue(siteUrl, blogPosts);
  const existingSlugs = new Set(queue.map(q => q.blogSlug).filter(Boolean));
  const base = (siteUrl || 'https://accounthealthappeals.com').replace(/\/$/, '');
  let added = 0;

  (blogPosts || []).forEach(p => {
    if (existingSlugs.has(p.slug)) return;
    const url = `${base}/blog/${encodeURIComponent(p.slug)}?utm_source=x&utm_medium=social&utm_campaign=blog`;
    const takeaway = Array.isArray(p.tldr) && p.tldr[0] ? p.tldr[0] : (p.excerpt || '').slice(0, 120);
    const text = `${p.title}\n\n${takeaway}\n\nRead free: ${url}`.slice(0, 278);
    queue.unshift({
      id: `x-blog-${p.slug.slice(0, 36)}`,
      channel: 'X (Twitter)',
      format: 'Blog Promo Post',
      status: 'draft',
      topic: p.category || 'Blog Advice',
      blogSlug: p.slug,
      createdAt: new Date().toISOString().slice(0, 10),
      text
    });
    added += 1;
  });

  if (added > 0) writeJsonSafe(QUEUE_FILE, queue);
  return { queue, added };
}

function updatePostStatus(id, status, publishedTweetUrl) {
  const queue = readJsonSafe(QUEUE_FILE, []);
  const item = queue.find(q => q.id === id);
  if (!item) return null;
  item.status = status;
  if (status === 'published') item.publishedAt = new Date().toISOString();
  if (publishedTweetUrl) item.publishedUrl = publishedTweetUrl;
  writeJsonSafe(QUEUE_FILE, queue);
  return item;
}

function addCustomPost({ channel, format, topic, text }) {
  const queue = readJsonSafe(QUEUE_FILE, []);
  const item = {
    id: 'post-' + Date.now(),
    channel: String(channel || 'X (Twitter)').trim(),
    format: String(format || 'Single Post').trim(),
    topic: String(topic || 'Seller Advice').trim(),
    status: 'draft',
    createdAt: new Date().toISOString().slice(0, 10),
    text: String(text || '').trim()
  };
  queue.unshift(item);
  writeJsonSafe(QUEUE_FILE, queue);
  return item;
}

// RFC 5849 OAuth 1.0a signing for X (Twitter) API v2 (Zero dependencies!)
function pctEncode(str) {
  return encodeURIComponent(String(str)).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

function buildOAuth1Header(method, url, creds) {
  const oauthParams = {
    oauth_consumer_key: creds.apiKey,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: creds.accessToken,
    oauth_version: '1.0'
  };
  const paramStr = Object.keys(oauthParams)
    .sort()
    .map(k => `${pctEncode(k)}=${pctEncode(oauthParams[k])}`)
    .join('&');
  const baseStr = [method.toUpperCase(), pctEncode(url), pctEncode(paramStr)].join('&');
  const signingKey = `${pctEncode(creds.apiSecret)}&${pctEncode(creds.accessSecret)}`;
  const sig = crypto.createHmac('sha1', signingKey).update(baseStr).digest('base64');
  oauthParams.oauth_signature = sig;

  return 'OAuth ' + Object.keys(oauthParams)
    .sort()
    .map(k => `${pctEncode(k)}="${pctEncode(oauthParams[k])}"`)
    .join(', ');
}

function getXConfig() {
  const apiKey = process.env.X_API_KEY || '';
  const apiSecret = process.env.X_API_SECRET || '';
  const accessToken = process.env.X_ACCESS_TOKEN || '';
  const accessSecret = process.env.X_ACCESS_SECRET || '';
  const autoPostEnabled = String(process.env.AUTO_POST_X || 'false').toLowerCase() === 'true';
  return {
    configured: Boolean(apiKey && apiSecret && accessToken && accessSecret),
    autoPostEnabled,
    creds: { apiKey, apiSecret, accessToken, accessSecret }
  };
}

async function publishTweetToX(text) {
  const cfg = getXConfig();
  if (!cfg.configured) {
    throw new Error('X API credentials are not configured on Render yet. Add X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, and X_ACCESS_SECRET in Render Environment Variables—or use the 1-Click Post on X button right now.');
  }
  const url = 'https://api.twitter.com/2/tweets';
  const authHeader = buildOAuth1Header('POST', url, cfg.creds);
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text: String(text || '').slice(0, 280) })
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data?.detail || data?.title || `X API error (${resp.status})`);
  }
  const tweetId = data?.data?.id || '';
  return {
    id: tweetId,
    url: tweetId ? `https://x.com/i/web/status/${tweetId}` : null
  };
}

function getDripStatus(existingBlogPosts) {
  const existingSlugs = new Set((existingBlogPosts || []).map(p => p.slug));
  const remaining = BLOG_DRIP_BANK.filter(a => !existingSlugs.has(a.slug));
  const state = readJsonSafe(DRIP_STATE_FILE, { publishedCount: 0, lastPublishedAt: null });
  return {
    queuedCount: remaining.length,
    queuedArticles: remaining.map(a => ({ slug: a.slug, title: a.title, category: a.category })),
    lastPublishedAt: state.lastPublishedAt
  };
}

function publishNextDripBlog(blogFile, siteUrl) {
  const posts = readJsonSafe(blogFile, []);
  const existingSlugs = new Set(posts.map(p => p.slug));
  const next = BLOG_DRIP_BANK.find(a => !existingSlugs.has(a.slug));
  if (!next) return { published: false, reason: 'All queued advice articles are already live on /blog.' };

  const today = new Date().toISOString().slice(0, 10);
  const newPost = { ...next, publishedAt: today, updatedAt: today, featuredHub: false };
  posts.unshift(newPost);
  writeJsonSafe(blogFile, posts);

  const state = readJsonSafe(DRIP_STATE_FILE, { publishedCount: 0, lastPublishedAt: null });
  state.publishedCount = (state.publishedCount || 0) + 1;
  state.lastPublishedAt = new Date().toISOString();
  writeJsonSafe(DRIP_STATE_FILE, state);

  syncQueueWithBlogs(siteUrl, posts);
  return { published: true, post: newPost };
}

module.exports = {
  loadQueue,
  syncQueueWithBlogs,
  updatePostStatus,
  addCustomPost,
  getXConfig,
  publishTweetToX,
  getDripStatus,
  publishNextDripBlog
};
