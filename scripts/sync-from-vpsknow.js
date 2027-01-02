// Sync VPS provider data from the private VPSKnow source repo.
// Reads _vpsknow/src/data/vpsProviders.ts (path overridable via VPSKNOW_DATA_PATH),
// parses the exported arrays and writes data/vps.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = process.env.VPSKNOW_SOURCE_DIR || join(root, '_vpsknow');
const dataPath = process.env.VPSKNOW_DATA_PATH || 'src/data/vpsProviders.ts';
const sourceFile = join(sourceRoot, dataPath);
const dryRun = process.argv.includes('--dry-run');

if (!existsSync(sourceFile)) {
  console.error(`Source file not found: ${sourceFile}`);
  console.error('Checkout the private VPSKnow repo into _vpsknow/ first (see docs/sync-setup.md).');
  process.exit(1);
}

const source = readFileSync(sourceFile, 'utf8');
const dataDir = dirname(sourceFile);
const reviewsFile = join(dataDir, 'reviews.ts');

// Extract the latest "Updated:" date across vpsProviders.ts and reviews.ts for versioning.
const extractUpdated = (text) => text.match(/\/\/ Updated: (\d{4}-\d{2}-\d{2})/)?.[1] || '';
const providerUpdated = extractUpdated(source);
const reviewsUpdated = existsSync(reviewsFile) ? extractUpdated(readFileSync(reviewsFile, 'utf8')) : '';
const latestDate = [providerUpdated, reviewsUpdated].filter(Boolean).sort().pop();
const version = latestDate || new Date().toISOString().slice(0, 10);

// Import the TypeScript data module directly using Node's built-in type stripping.
const data = await import(pathToFileURL(sourceFile).href);

let vpsReviews = [];
if (existsSync(reviewsFile)) {
  const reviewsMod = await import(pathToFileURL(reviewsFile).href);
  if (Array.isArray(reviewsMod.vpsReviews)) {
    vpsReviews = reviewsMod.vpsReviews;
  }
}

let getVpsRiskOverride = null;
const riskFile = join(dataDir, 'vpsRiskOverrides.ts');
if (existsSync(riskFile)) {
  const riskMod = await import(pathToFileURL(riskFile).href);
  if (typeof riskMod.getVpsRiskOverride === 'function') {
    getVpsRiskOverride = riskMod.getVpsRiskOverride;
  }
}

// Group the full provider list by its `cat` field, preserving source order.
const categories = {};
for (const p of data.allVpsProviders) {
  if (!categories[p.cat]) categories[p.cat] = [];
  categories[p.cat].push({
    name: p.name,
    url: p.url,
    regionText: p.regionText,
    feature: p.feature,
    price: p.price,
    codes: p.codes,
  });
}
const categoryCount = Object.keys(categories).length;

let rawStats = Array.isArray(data.vpsStats) ? data.vpsStats : null;
if (!rawStats && typeof data.buildVpsStats === 'function') {
  const recommendableProviders = getVpsRiskOverride
    ? data.allVpsProviders.filter((p) => !getVpsRiskOverride(p))
    : data.allVpsProviders;

  const reviewedProviderCount =
    typeof data.resolveVpsProviderReviewInfo === 'function' && vpsReviews.length > 0
      ? recommendableProviders.filter((p) => Boolean(data.resolveVpsProviderReviewInfo(p.name, vpsReviews))).length
      : recommendableProviders.filter((p) => p.badge === '已实测' || Boolean(p.reviewUrl)).length;

  const reviewCount = vpsReviews.length || (data.vpsReviewTracks?.length ?? 0);

  rawStats = data.buildVpsStats({
    providerCount: data.allVpsProviders.length,
    reviewedProviderCount,
    reviewCount,
  });
}

if (!Array.isArray(rawStats)) {
  throw new Error(`Unable to derive stats from ${sourceFile}: expected vpsStats or buildVpsStats export.`);
}

// Keep category-count stat aligned with actual categories object.
const normalizedStats = rawStats.map(({ value, label }) => ({
  value: label === '线路与用途分类' ? String(categoryCount) : value,
  label,
}));

const SITE = 'https://www.vpsknow.com';
const abs = (p) => (p ? (p.startsWith('http') ? p : SITE + p) : undefined);

const card = (p) => ({
  name: p.name,
  url: p.url,
  desc: p.desc,
  badge: p.badge,
  ...(p.reviewUrl ? { reviewUrl: abs(p.reviewUrl) } : {}),
});

// Merge curated reviewTracks with any newer published vpsReviews from reviews.ts
// so newly published reviews appear immediately without waiting for manual track copies.
const curatedByHref = new Map();
for (const t of data.vpsReviewTracks || []) {
  const href = abs(t.href);
  if (href) {
    curatedByHref.set(href, {
      title: t.title,
      desc: t.desc,
      focus: Array.isArray(t.focus) ? t.focus : [],
      href,
    });
  }
}

const reviewTracks = [];
const seenHrefs = new Set();

if (vpsReviews.length > 0) {
  const sortedReviews = [...vpsReviews].sort((a, b) =>
    String(b.lastTested || b.updated || '').localeCompare(String(a.lastTested || a.updated || ''))
  );
  for (const r of sortedReviews) {
    const href = abs(r.slug);
    if (!href || seenHrefs.has(href)) continue;
    seenHrefs.add(href);
    const curated = curatedByHref.get(href);
    if (curated) {
      reviewTracks.push({
        ...curated,
        updated: r.lastTested || r.updated || undefined,
      });
    } else {
      const focus = [];
      if (r.status) focus.push(r.status);
      if (r.price) focus.push(r.price.split('（')[0].trim());
      if (Array.isArray(r.tags) && r.tags.length) focus.push(r.tags.slice(0, 2).join(' / '));
      reviewTracks.push({
        title: r.title,
        desc: r.verdict || r.summary || '',
        focus: focus.filter(Boolean).slice(0, 3),
        href,
        updated: r.lastTested || r.updated || undefined,
      });
    }
  }
}

for (const [href, curated] of curatedByHref) {
  if (!seenHrefs.has(href)) {
    seenHrefs.add(href);
    reviewTracks.push(curated);
  }
}

const output = {
  version,
  source: 'VPSKnow (https://www.vpsknow.com/vps-recommendations)',
  stats: normalizedStats,
  featured: data.featuredVpsProviders.map(card),
  residential: data.residentialVpsProviders.map(card),
  nat: data.natVpsProviders.map(card),
  free: data.freeVpsProviders.map(card),
  categories,
  reviewStandards: data.vpsReviewStandards.map(({ title, desc }) => ({ title, desc })),
  reviewTracks,
  total: data.allVpsProviders.length,
};

const json = JSON.stringify(output, null, 2) + '\n';
if (dryRun) {
  console.log(`[dry-run] version=${version} total=${output.total} reviews=${reviewTracks.length} categories=${Object.keys(categories).join(', ')}`);
} else {
  writeFileSync(join(root, 'data', 'vps.json'), json);
  console.log(`Wrote data/vps.json: version=${version}, ${output.total} providers, ${reviewTracks.length} reviews, ${categoryCount} categories.`);
}
