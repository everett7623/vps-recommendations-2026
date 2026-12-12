// Sync VPS provider data from the private VPSKnow source repo.
// Reads _vpsknow/src/data/vpsProviders.ts (path overridable via VPSKNOW_DATA_PATH),
// parses the exported arrays and writes data/vps.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = process.env.VPSKNOW_DATA_PATH || 'src/data/vpsProviders.ts';
const sourceFile = join(root, '_vpsknow', dataPath);
const dryRun = process.argv.includes('--dry-run');

if (!existsSync(sourceFile)) {
  console.error(`Source file not found: ${sourceFile}`);
  console.error('Checkout the private VPSKnow repo into _vpsknow/ first (see docs/sync-setup.md).');
  process.exit(1);
}

const source = readFileSync(sourceFile, 'utf8');

// Extract the "Updated:" date from the source header for versioning.
const updatedMatch = source.match(/\/\/ Updated: (\d{4}-\d{2}-\d{2})/);
const version = updatedMatch ? updatedMatch[1] : new Date().toISOString().slice(0, 10);

// Turn the TypeScript data module into plain JS and evaluate the exports.
// The source is our own trusted data file (object literals only).
const js = source
  .replace(/^\/\/.*$/gm, '')
  .replace(/type VpsProviderCard = \{[^}]*\};/s, '')
  .replace(/: VpsProviderCard\[\]/g, '')
  .replace(/ as const/g, '')
  .replace(/export const /g, 'const ');

const factory = new Function(
  `${js}\nreturn { vpsStats, featuredVpsProviders, residentialVpsProviders, natVpsProviders, freeVpsProviders, allVpsProviders, vpsReviewStandards, vpsReviewTracks };`
);
const data = factory();

const SITE = 'https://www.vpsknow.com';
const abs = (p) => (p ? (p.startsWith('http') ? p : SITE + p) : undefined);

const card = (p) => ({
  name: p.name,
  url: p.url,
  desc: p.desc,
  badge: p.badge,
  ...(p.reviewUrl ? { reviewUrl: abs(p.reviewUrl) } : {}),
});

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

const output = {
  version,
  source: 'VPSKnow (https://www.vpsknow.com/vps-recommendations)',
  stats: data.vpsStats.map(({ value, label }) => ({ value, label })),
  featured: data.featuredVpsProviders.map(card),
  residential: data.residentialVpsProviders.map(card),
  nat: data.natVpsProviders.map(card),
  free: data.freeVpsProviders.map(card),
  categories,
  reviewStandards: data.vpsReviewStandards.map(({ title, desc }) => ({ title, desc })),
  reviewTracks: data.vpsReviewTracks.map((t) => ({
    title: t.title,
    desc: t.desc,
    focus: t.focus,
    href: abs(t.href),
  })),
  total: data.allVpsProviders.length,
};

const json = JSON.stringify(output, null, 2) + '\n';
if (dryRun) {
  console.log(`[dry-run] version=${version} total=${output.total} categories=${Object.keys(categories).join(', ')}`);
} else {
  writeFileSync(join(root, 'data', 'vps.json'), json);
  console.log(`Wrote data/vps.json: version=${version}, ${output.total} providers, ${Object.keys(categories).length} categories.`);
}
