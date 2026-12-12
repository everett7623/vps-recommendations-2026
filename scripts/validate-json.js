// Validate data/vps.json structure and link formats.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'data', 'vps.json'), 'utf8'));
const errors = [];

if (!/^\d{4}-\d{2}-\d{2}$/.test(data.version || '')) errors.push(`bad version: ${data.version}`);
if (!Array.isArray(data.featured) || data.featured.length === 0) errors.push('featured is empty');

let counted = 0;
for (const [name, list] of Object.entries(data.categories || {})) {
  if (!Array.isArray(list) || list.length === 0) errors.push(`category ${name} is empty`);
  for (const p of list) {
    counted++;
    for (const field of ['name', 'url', 'regionText', 'feature', 'price']) {
      if (!p[field]) errors.push(`${name}/${p.name || '?'} missing ${field}`);
    }
    if (p.url && !/^https:\/\//.test(p.url)) errors.push(`${p.name} url not https: ${p.url}`);
  }
}
if (counted !== data.total) errors.push(`total mismatch: counted ${counted}, total ${data.total}`);

for (const section of ['featured', 'residential', 'nat', 'free']) {
  for (const p of data[section] || []) {
    if (!p.name || !p.url || !p.desc || !p.badge) errors.push(`${section}/${p.name || '?'} incomplete card`);
    if (p.reviewUrl && !p.reviewUrl.startsWith('https://www.vpsknow.com/')) {
      errors.push(`${p.name} reviewUrl not absolute VPSKnow URL: ${p.reviewUrl}`);
    }
  }
}

if (errors.length) {
  console.error('Validation failed:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log(`OK: ${data.total} providers in ${Object.keys(data.categories).length} categories, version ${data.version}.`);
