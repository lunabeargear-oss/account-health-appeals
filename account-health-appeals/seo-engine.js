const fs = require('fs');
const path = require('path');

const ALGO_FILE = path.join(__dirname, 'data', 'seo-algorithm.json');

const DEFAULT_STATE = {
  version: '1.0.0',
  algorithmName: 'Organic Gravity Engine (OGE)',
  updatedAt: new Date().toISOString(),
  totalSignalsProcessed: 0,
  // Adaptive weights (sum to 1.0) — dynamically adjusted by conversion feedback loop
  weights: {
    organicVelocity: 0.30,
    engagementDepth: 0.20,
    conversionPower: 0.25,
    competitorGap: 0.15,
    freshness: 0.10
  },
  learningHistory: [
    {
      date: '2026-12-03',
      event: 'Initial calibration from 8-competitor audit (Riverbend, eGrowth Partners, Amazon Sellers Lawyer, AMZ Sellers Attorney, My Amazon Guy, Seller Candy, DAM Law Firm, Got Suspended Clients)',
      adjustment: 'Prioritized commercial Section 3 / Account Health / Ungating service pages, FAQPage+HowTo schema, and Amazon Seller Forum pain-point clusters.'
    }
  ],
  pages: {}
};

function loadAlgoState() {
  try {
    if (!fs.existsSync(ALGO_FILE)) {
      fs.mkdirSync(path.dirname(ALGO_FILE), { recursive: true });
      fs.writeFileSync(ALGO_FILE, JSON.stringify(DEFAULT_STATE, null, 2), 'utf8');
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
    return JSON.parse(fs.readFileSync(ALGO_FILE, 'utf8'));
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

function saveAlgoState(state) {
  try {
    state.updatedAt = new Date().toISOString();
    fs.mkdirSync(path.dirname(ALGO_FILE), { recursive: true });
    fs.writeFileSync(ALGO_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('seo-engine save skipped:', err.message);
  }
}

function classifyReferrer(ref) {
  const r = String(ref || '').toLowerCase();
  if (!r) return 'direct';
  if (/google\.|bing\.|duckduckgo\.|yahoo\.|perplexity\.|chatgpt\.|openai\.|claude\./.test(r)) return 'organic';
  if (/reddit\.|sellercentral\.amazon|forums\.|quora\.|facebook\.|linkedin\.|instagram\.|t\.co|x\.com|youtube\./.test(r)) return 'community_social';
  return 'referral';
}

function recordSignal(payload) {
  const state = loadAlgoState();
  const pagePath = String(payload.path || '/').split('?')[0].slice(0, 180) || '/';
  const eventType = String(payload.event || 'pageview').slice(0, 40);
  const scrollPct = Math.max(0, Math.min(100, Number(payload.scrollPct) || 0));
  const dwellSec = Math.max(0, Math.min(1800, Number(payload.dwellSec) || 0));
  const refBucket = classifyReferrer(payload.referrer);

  if (!state.pages[pagePath]) {
    state.pages[pagePath] = {
      views: 0,
      organicViews: 0,
      communityViews: 0,
      ctaClicks: 0,
      checkoutStarts: 0,
      leadSubmits: 0,
      totalScroll: 0,
      scrollSamples: 0,
      totalDwellSec: 0,
      lastSignalAt: new Date().toISOString(),
      lastEditedAt: '2026-12-03T00:00:00.000Z',
      competitorGapScore: pagePath.startsWith('/services/') || pagePath === '/compare' ? 92 : pagePath.startsWith('/blog/') ? 85 : 75
    };
  }

  const p = state.pages[pagePath];
  p.lastSignalAt = new Date().toISOString();

  if (eventType === 'pageview') {
    p.views += 1;
    if (refBucket === 'organic') p.organicViews += 1;
    if (refBucket === 'community_social') p.communityViews += 1;
  } else if (eventType === 'engagement') {
    if (scrollPct > 0) {
      p.totalScroll += scrollPct;
      p.scrollSamples += 1;
    }
    p.totalDwellSec += dwellSec;
  } else if (eventType === 'cta_click') {
    p.ctaClicks += 1;
  } else if (eventType === 'checkout_start') {
    p.checkoutStarts += 1;
  } else if (eventType === 'lead_submit') {
    p.leadSubmits += 1;
  }

  state.totalSignalsProcessed = (state.totalSignalsProcessed || 0) + 1;

  // Self-learning weight adaptation every 25 signals when conversion data exists
  if (state.totalSignalsProcessed % 25 === 0) {
    recalibrateWeights(state);
  }

  saveAlgoState(state);
  return { ok: true, path: pagePath, totalSignalsProcessed: state.totalSignalsProcessed };
}

function recalibrateWeights(state) {
  const entries = Object.values(state.pages);
  const totalConversions = entries.reduce((s, p) => s + (p.checkoutStarts || 0) + (p.leadSubmits || 0), 0);
  if (totalConversions < 3) return;

  const organicConverted = entries.filter(p => (p.organicViews || 0) > 0 && ((p.checkoutStarts || 0) + (p.leadSubmits || 0)) > 0).length;
  const communityConverted = entries.filter(p => (p.communityViews || 0) > 0 && ((p.checkoutStarts || 0) + (p.leadSubmits || 0)) > 0).length;

  const w = state.weights;
  if (organicConverted >= communityConverted) {
    w.organicVelocity = Math.min(0.40, Number((w.organicVelocity + 0.02).toFixed(3)));
    w.conversionPower = Math.min(0.35, Number((w.conversionPower + 0.01).toFixed(3)));
  } else {
    w.engagementDepth = Math.min(0.30, Number((w.engagementDepth + 0.02).toFixed(3)));
    w.conversionPower = Math.min(0.35, Number((w.conversionPower + 0.01).toFixed(3)));
  }
  // Normalize weights to 1.0
  const sum = w.organicVelocity + w.engagementDepth + w.conversionPower + w.competitorGap + w.freshness;
  Object.keys(w).forEach(k => {
    w[k] = Number((w[k] / sum).toFixed(4));
  });

  state.learningHistory.unshift({
    date: new Date().toISOString().slice(0, 10),
    event: `Auto-recalibrated weights after ${state.totalSignalsProcessed} signals (${totalConversions} conversions)`,
    adjustment: JSON.stringify(w)
  });
  state.learningHistory = state.learningHistory.slice(0, 30);
}

function scorePage(pagePath, stats, weights) {
  const views = stats.views || 0;
  const organicShare = views > 0 ? ((stats.organicViews || 0) + (stats.communityViews || 0) * 0.85) / views : 0.5;
  const organicScore = Math.min(100, Math.round(organicShare * 60 + Math.min(40, Math.log2(views + 1) * 10)));

  const avgScroll = stats.scrollSamples > 0 ? stats.totalScroll / stats.scrollSamples : 55;
  const avgDwell = views > 0 ? (stats.totalDwellSec || 0) / views : 45;
  const engagementScore = Math.min(100, Math.round(avgScroll * 0.65 + Math.min(35, (avgDwell / 120) * 35)));

  const actions = (stats.ctaClicks || 0) + (stats.checkoutStarts || 0) * 3 + (stats.leadSubmits || 0) * 4;
  const convRate = views > 0 ? actions / views : 0;
  const conversionScore = Math.min(100, Math.round(convRate * 250 + Math.min(35, actions * 5)));

  const gapScore = Number(stats.competitorGapScore) || 75;

  const daysSinceEdit = Math.max(0, (Date.now() - new Date(stats.lastEditedAt || '2026-12-03').getTime()) / 86400000);
  const freshnessScore = Math.max(15, Math.round(100 - daysSinceEdit * 1.5));

  const ogs = Math.round(
    organicScore * weights.organicVelocity +
    engagementScore * weights.engagementDepth +
    conversionScore * weights.conversionPower +
    gapScore * weights.competitorGap +
    freshnessScore * weights.freshness
  );

  let action = 'OPTIMIZE';
  let recommendation = 'Test sharper title/H1 and add 2 high-intent FAQ items + calculator CTA.';
  if (ogs >= 70) {
    action = 'SCALE';
    recommendation = 'Winning page: spawn 2 sibling long-tail guides, add internal links from homepage, and repurpose into Instagram/LinkedIn carousel.';
  } else if (daysSinceEdit > 45 || (views >= 20 && convRate < 0.02)) {
    action = 'REFRESH';
    recommendation = 'Low conversion or aging content: rewrite hook, update 2026–2027 Amazon policy specifics, and strengthen above-the-fold CTA.';
  }

  return {
    path: pagePath,
    organicGravityScore: ogs,
    action,
    recommendation,
    metrics: {
      views,
      organicViews: stats.organicViews || 0,
      communityViews: stats.communityViews || 0,
      ctaClicks: stats.ctaClicks || 0,
      checkoutStarts: stats.checkoutStarts || 0,
      leadSubmits: stats.leadSubmits || 0,
      avgScrollPct: Math.round(avgScroll),
      freshnessScore
    }
  };
}

function getScorecard(guides, blogPosts, serviceSlugs) {
  const state = loadAlgoState();
  const allPaths = new Set([
    '/',
    '/ai-hub',
    '/scanner',
    '/compare',
    '/blog',
    ...serviceSlugs.map(s => `/services/${s}`),
    ...blogPosts.map(b => `/blog/${b.slug}`),
    ...guides.map(g => `/guides/${g.slug}`),
    ...Object.keys(state.pages || {})
  ]);

  const ranked = Array.from(allPaths).map(p => {
    const stats = state.pages[p] || {
      views: 0,
      organicViews: 0,
      communityViews: 0,
      ctaClicks: 0,
      checkoutStarts: 0,
      leadSubmits: 0,
      totalScroll: 0,
      scrollSamples: 0,
      totalDwellSec: 0,
      lastEditedAt: '2026-12-03T00:00:00.000Z',
      competitorGapScore: p.startsWith('/services/') || p === '/compare' ? 92 : p.startsWith('/blog/') ? 85 : 75
    };
    return scorePage(p, stats, state.weights);
  }).sort((a, b) => b.organicGravityScore - a.organicGravityScore);

  const summary = {
    totalTrackedUrls: ranked.length,
    scaleCount: ranked.filter(r => r.action === 'SCALE').length,
    optimizeCount: ranked.filter(r => r.action === 'OPTIMIZE').length,
    refreshCount: ranked.filter(r => r.action === 'REFRESH').length,
    totalSignalsProcessed: state.totalSignalsProcessed || 0
  };

  return {
    algorithm: state.algorithmName,
    version: state.version,
    updatedAt: state.updatedAt,
    weights: state.weights,
    summary,
    learningHistory: state.learningHistory || [],
    topScaleOpportunities: ranked.filter(r => r.action === 'SCALE').slice(0, 8),
    topOptimizeTargets: ranked.filter(r => r.action === 'OPTIMIZE').slice(0, 8),
    refreshQueue: ranked.filter(r => r.action === 'REFRESH').slice(0, 8),
    allPages: ranked
  };
}

module.exports = { recordSignal, getScorecard };
