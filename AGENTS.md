# AGENTS.md

Guidance for AI agents working in this repository.

## Project overview

A curated, data-driven VPS provider recommendation directory (Chinese). Data is synced daily from the private VPSKnow source repo (`src/data/vpsProviders.ts`) into `data/vps.json`; `README.md` is generated from it. No build step, no runtime code, no dependencies.

## Repository structure

```
data/vps.json                  ← Canonical structured data synced from VPSKnow (single source of truth)
README.md                      ← Generated listing (do not hand-edit)
scripts/sync-from-vpsknow.js   ← Parse _vpsknow/src/data/vpsProviders.ts → data/vps.json
scripts/generate-readme.js     ← data/vps.json → README.md (--check verifies freshness)
scripts/validate-json.js       ← Structural and link-format validation
docs/faq.md                    ← User-facing FAQ
docs/methodology.md            ← Category, review and risk criteria
docs/sync-setup.md             ← Secrets and daily sync setup
public/og-image.svg            ← README header image
.github/workflows/sync.yml     ← Daily sync from private source repo
```

## Data model (`data/vps.json`)

- `version` — source data date `YYYY-MM-DD`
- `stats` — headline numbers from VPSKnow
- `featured` / `residential` / `nat` / `free` — curated cards: `{name, url, desc, badge, reviewUrl?}`
- `categories` — keyed by category name （亚洲优化 / 家宽 / ISP / 欧美云主机 / 低价高性价比 / NAT低价机 / 免费VPS / 大硬盘 / 独立服务器）, each a list of `{name, url, regionText, feature, price, codes}`
- `reviewStandards`, `reviewTracks` — review criteria and published review links
- `total` — provider count in `categories`

Outbound purchase links are mostly `go.uukk.de` affiliate short links; keep them verbatim. Review links are absolute `https://www.vpsknow.com/...` URLs.

## Rules

- Never hand-edit `README.md` or `data/vps.json`; change the VPSKnow source data or the generator scripts, then regenerate.
- Only use facts present in the source data. Do not invent prices, specs, or speed-test results. Keep 已实测 / 待实测 badges truthful.
- Never commit secrets. Sync credentials live only in GitHub Actions Secrets (see docs/sync-setup.md). `_vpsknow/` is gitignored.
- After changing scripts or docs, run `npm run validate`.
- Commit messages: Simplified Chinese with English type prefix (e.g. `docs: 更新同步说明`).
