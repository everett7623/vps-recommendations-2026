// Generate README.md from data/vps.json.
// Usage: node scripts/generate-readme.js [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'data', 'vps.json'), 'utf8'));
const checkOnly = process.argv.includes('--check');

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');
const normLf = (s) => String(s ?? '').replace(/\r\n/g, '\n');
const escapeShieldsValue = (v) => encodeURIComponent(String(v ?? '').replace(/-/g, '--'));
const anchor = (s) =>
  s.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').trim().replace(/\s+/g, '-');

const CATEGORY_META = {
  '亚洲优化': { icon: '🚀', intro: '面向国内访问优化的线路：CN2 GIA、AS9929、CMIN2、BGP 直连等，适合建站、代理出口与低延迟用途。' },
  '家宽 / ISP': { icon: '🏠', intro: '原生住宅 / ISP IP 出口，适合 AI 服务、流媒体与需要干净 IP 属性的场景；注意部分商家限制建站端口。' },
  '欧美云主机': { icon: '☁️', intro: '欧洲、美国大厂与老牌云主机，适合建站、开发机与长期稳定运行，国内回程多为普通线路。' },
  '低价高性价比': { icon: '💸', intro: '低价年付与入门练手机，适合轻量服务、备用节点与学习用途；年付前先看续费价格。' },
  'NAT低价机': { icon: '🚇', intro: '共享 IPv4 + 端口转发的 NAT VPS，价格极低，适合轻量脚本与小流量服务，不适合需要独立 IP 的场景。' },
  '免费VPS': { icon: '🎁', intro: '大厂免费额度与新户赠金，开机前务必看清账户资格、地区限制与超额计费规则。' },
  '大硬盘': { icon: '💾', intro: '大容量存储与 Seedbox 向商家，适合备份、媒体库与大文件分发。' },
  '独立服务器': { icon: '🖥️', intro: '独立服务器（独服）商家，适合高负载、独享硬件与企业级用途。' },
};

const cardTable = (list) => [
  '| 服务商 | 线路与机房特点 | 状态 | 测评 | 购买 |',
  '|---|---|---|---|---|',
  ...list.map(
    (p) =>
      `| **${esc(p.name)}** | ${esc(p.desc)} | ${esc(p.badge)} | ${p.reviewUrl ? `[查看测评](${p.reviewUrl})` : '—'} | [官网直达](${p.url}) |`
  ),
].join('\n');

const simpleCardTable = (list) => [
  '| 服务商 | 规则与特点说明 | 标签 | 入口 |',
  '|---|---|---|---|',
  ...list.map(
    (p) => `| **${esc(p.name)}** | ${esc(p.desc)} | ${esc(p.badge)} | [官网直达](${p.url}) |`
  ),
].join('\n');

const categoryTable = (list) => [
  '| 服务商 | 地区 | 特点 | 参考价格 | 购买 |',
  '|---|---|---|---|---|',
  ...list.map(
    (p) => `| **${esc(p.name)}** | ${esc(p.regionText)} | ${esc(p.feature)} | ${esc(p.price)} | [官网直达](${p.url}) |`
  ),
].join('\n');

const categoryNames = Object.keys(data.categories);
const lines = [];

const REPO_PATH = 'everett7623/vps-recommendations';
const LEGACY_VISITOR_ID = 'everett7623.vps-recommendations-2026';
const dataYear = (data.version || '').slice(0, 4);
const DISPLAY_YEAR = /^\d{4}$/.test(dataYear) && Number(dataYear) >= 2027 ? dataYear : '2027';

lines.push(`# VPS 推荐清单（${DISPLAY_YEAR}）｜亚洲优化 / 家宽 ISP / 低价年付 / 免费 VPS`);
lines.push('');
lines.push(`![GitHub last commit](https://img.shields.io/github/last-commit/${REPO_PATH})`);
lines.push(`![Stars](https://img.shields.io/github/stars/${REPO_PATH}?style=social)`);
lines.push(`![Forks](https://img.shields.io/github/forks/${REPO_PATH}?style=social)`);
lines.push(`![Included](https://img.shields.io/badge/Included-${data.total}%20Providers-informational)`);
lines.push(`![Reviews](https://img.shields.io/badge/Reviews-${data.reviewTracks.length}%20Published-success)`);
lines.push(`![Updated](https://img.shields.io/badge/Data-${escapeShieldsValue(data.version)}-blue)`);
lines.push(`![Visitors](https://visitor-badge.laobi.icu/badge?page_id=${LEGACY_VISITOR_ID})`);
lines.push('[![许可证：CC BY-NC-SA 4.0](https://img.shields.io/badge/license-CC_BY--NC--SA_4.0-lightgrey)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)');
lines.push('');
lines.push(`> **📌 本项目定位：** VPS 服务商推荐索引与筛选清单 | 收录 **${data.total}** 家服务商、**${categoryNames.length}** 个线路与用途分类、**${data.reviewTracks.length}** 篇公开实测入口 | 每日自动同步自 VPSKnow（数据版本 \`${data.version}\`）`);
lines.push('> 如果这个项目对你有帮助，请点个 Star ⭐ 支持一下！');
lines.push('>');
lines.push('> 💡 **更全的图文评测、晚高峰实测与选购指南请访问：** [VPSKnow.com/vps-recommendations](https://www.vpsknow.com/vps-recommendations)');
lines.push(`> 🛠️ **发现涨价/失效/跑路？** [提交 Issue 反馈](https://github.com/${REPO_PATH}/issues/new/choose) · 详见 [收录与风险口径](docs/methodology.md)`);
lines.push('');
lines.push('![OG Preview](public/og-image.svg)');
lines.push('');
lines.push(`**关键词：** VPS推荐、VPS测评、CN2 GIA、AS9929、CMIN2、家宽VPS、住宅IP、NAT VPS、免费VPS、低价VPS、年付VPS、香港VPS、日本VPS、美国VPS、独立服务器、Seedbox、${DISPLAY_YEAR} VPS推荐`);
lines.push('');
lines.push('---');
lines.push('');
lines.push('## 📋 目录导航');
lines.push('');
lines.push('- [⚡ 快速选择指南](#-快速选择指南)');
lines.push('- [🏆 本期主推](#-本期主推)');
if (data.residential?.length) lines.push('- [🏠 家宽 / ISP 精选](#-家宽--isp-精选)');
if (data.nat?.length) lines.push('- [🚇 NAT 低价机精选](#-nat-低价机精选)');
if (data.free?.length) lines.push('- [🎁 免费 VPS 额度指南](#-免费-vps-额度指南)');
for (const name of categoryNames) {
  const meta = CATEGORY_META[name] || { icon: '📦' };
  lines.push(`- [${meta.icon} ${name}](#${anchor(`${meta.icon} ${name}`)})`);
}
lines.push('- [🧪 实测测评入口](#-实测测评入口)');
lines.push('- [📐 测评标准](#-测评标准)');
lines.push('- [❓ 常见问题与说明](#-常见问题与说明)');
lines.push('- [🔗 相关项目](#-相关项目)');
lines.push('');
lines.push('---');
lines.push('');
lines.push('## ⚡ 快速选择指南');
lines.push('');
lines.push('| 你的需求 | 先看分类 | 说明 |');
lines.push('|---|---|---|');
lines.push('| 国内访问快、建站/代理出口 | 亚洲优化 | CN2 GIA / 9929 / CMIN2 三网优化，晚高峰表现优先 |');
lines.push('| AI 服务、流媒体、干净 IP | 家宽 / ISP | 原生住宅属性，注意建站端口限制与风控边界 |');
lines.push('| 欧洲/美国建站、开发机 | 欧美云主机 | 大厂与老牌商家，稳定优先，国内回程普通 |');
lines.push('| 预算低、练手备用 | 低价高性价比 / NAT低价机 | 先看续费价；NAT 无独立 IPv4 |');
lines.push('| 零成本试用 | 免费VPS | 看清资格、地区与超额计费，避免意外扣费 |');
lines.push('| 备份、媒体库、大文件 | 大硬盘 | Seedbox 与大容量存储 |');
lines.push('| 高负载、独享硬件 | 独立服务器 | 独服商家，注意安装费与续费口径 |');
lines.push('');
lines.push('> 选购顺序建议：先定用途与地区 → 看线路类型 → 查实测测评 → 最后比价格与续费。价格为 VPSKnow 收录时的参考口径，购买前以商家官网为准。');
lines.push('');
lines.push('---');
lines.push('');
lines.push('## 🏆 本期主推');
lines.push('');
lines.push(cardTable(data.featured));
lines.push('');
lines.push('---');
lines.push('');

if (data.residential?.length) {
  lines.push('## 🏠 家宽 / ISP 精选');
  lines.push('');
  lines.push('适合 AI 服务、流媒体解锁与对 IP 属性敏感的场景。**注意：** 「住宅 IP / 双 ISP / ISP ASN」并非同一概念，部分商家禁止 80/443 建站或不提供退款，购买前务必先看条款与实测证据。');
  lines.push('');
  lines.push(cardTable(data.residential));
  lines.push('');
  lines.push('---');
  lines.push('');
}

if (data.nat?.length) {
  lines.push('## 🚇 NAT 低价机精选');
  lines.push('');
  lines.push('共享 IPv4 + 端口转发的极低价机器，适合轻量脚本、探针与中转练手；**不适合**建站或需要独立 IPv4 的业务。');
  lines.push('');
  lines.push(simpleCardTable(data.nat));
  lines.push('');
  lines.push('---');
  lines.push('');
}

if (data.free?.length) {
  lines.push('## 🎁 免费 VPS 额度指南');
  lines.push('');
  lines.push('大厂免费额度规则常有调整，开机前请确认账户资格、主区域限制与预算告警，避免 IPv4、磁盘或出站流量产生额外扣费。');
  lines.push('');
  lines.push(simpleCardTable(data.free));
  lines.push('');
  lines.push('---');
  lines.push('');
}

for (const name of categoryNames) {
  const meta = CATEGORY_META[name] || { icon: '📦', intro: '' };
  const list = data.categories[name];
  lines.push(`## ${meta.icon} ${name}`);
  lines.push('');
  if (meta.intro) {
    lines.push(meta.intro);
    lines.push('');
  }
  lines.push(`共 ${list.length} 家。`);
  lines.push('');
  lines.push(categoryTable(list));
  lines.push('');
  lines.push('---');
  lines.push('');
}

lines.push('## 🧪 实测测评入口');
lines.push('');
lines.push(`以下共收录 **${data.reviewTracks.length}** 篇 VPSKnow 公开实测，记录线路回程、晚高峰、IP 属性与价格风险证据（优先展示最新 12 篇，其余可展开查看）：`);
lines.push('');

const RECENT_REVIEWS = 12;
const reviewRows = (list) => [
  '| 测评 | 关注点 | 更新 | 链接 |',
  '|---|---|---|---|',
  ...list.map(
    (t) =>
      `| ${esc(t.title)} | ${esc((t.focus || []).join(' / ') || '实测记录')} | ${esc(t.updated || '—')} | [查看测评](${t.href}) |`
  ),
];

lines.push(...reviewRows(data.reviewTracks.slice(0, RECENT_REVIEWS)));
if (data.reviewTracks.length > RECENT_REVIEWS) {
  const rest = data.reviewTracks.slice(RECENT_REVIEWS);
  lines.push('');
  lines.push(`<details>`);
  lines.push(`<summary>展开查看其余 ${rest.length} 篇历史实测测评</summary>`);
  lines.push('');
  lines.push(...reviewRows(rest));
  lines.push('');
  lines.push(`</details>`);
}
lines.push('');
lines.push('---');
lines.push('');
lines.push('## 📐 测评标准');
lines.push('');
for (const s of data.reviewStandards) {
  lines.push(`- **${s.title}**：${s.desc}`);
}
lines.push('');
lines.push('更完整的筛选与风险口径见 [docs/methodology.md](docs/methodology.md)。');
lines.push('');
lines.push('---');
lines.push('');
lines.push('## ❓ 常见问题与说明');
lines.push('');
lines.push('- **数据从哪来？** 本清单每日自动同步自 [VPSKnow VPS 推荐页](https://www.vpsknow.com/vps-recommendations) 的结构化数据，`data/vps.json` 为同步产物，README 由脚本生成，请勿手工编辑。');
lines.push('- **价格准吗？** 表中价格为收录时的参考口径，商家促销、库存与续费价随时变化，购买前以官网结算页为准。');
lines.push('- **链接是推广链接吗？** 部分「官网直达」链接为推广（affiliate）短链，通过它购买可能为 VPSKnow 带来佣金，不影响你的价格；收录与排序不以佣金为唯一标准，实测状态如实标注「已实测 / 待实测」。');
lines.push('- **待实测是什么意思？** 该商家已收录但尚未完成 VPSKnow 实测流程，线路与 IP 属性以商家宣称为准，购买前请自行核实。');
lines.push('- **更多问题**：见 [docs/faq.md](docs/faq.md)。');
lines.push('');
lines.push('---');
lines.push('');
lines.push('## 🔗 相关项目');
lines.push('');
lines.push('- [VPSKnow 官网](https://www.vpsknow.com) · [VPS 推荐榜单](https://www.vpsknow.com/vps-recommendations) · [IP 工具箱](https://www.vpsknow.com/ip-check)');
lines.push('- [机场推荐清单（everett7623/airport-recommendations）](https://github.com/everett7623/airport-recommendations)');
lines.push('- [收录与风险口径](docs/methodology.md) · [常见问题](docs/faq.md) · [每日同步说明](docs/sync-setup.md)');
lines.push('');
lines.push('---');
lines.push('');
lines.push('## 📄 许可证');
lines.push('');
lines.push('本项目数据与文档采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 许可证。转载请注明来源 VPSKnow 与本仓库。');
lines.push('');

const readme = lines.join('\n');
const ogPath = join(root, 'public', 'og-image.svg');
const ogCurrent = readFileSync(ogPath, 'utf8');
const ogNext = ogCurrent
  .replace(/VPS 推荐清单 \d{4}/g, `VPS 推荐清单 ${DISPLAY_YEAR}`)
  .replace(/\d{4} 精选索引/g, `${DISPLAY_YEAR} 精选索引`);

if (checkOnly) {
  const current = readFileSync(join(root, 'README.md'), 'utf8');
  if (normLf(current) !== normLf(readme) || normLf(ogCurrent) !== normLf(ogNext)) {
    console.error('Generated files are out of date. Run: node scripts/generate-readme.js');
    process.exit(1);
  }
  console.log('README.md and public/og-image.svg are up to date.');
} else {
  writeFileSync(join(root, 'README.md'), readme);
  if (normLf(ogCurrent) !== normLf(ogNext)) writeFileSync(ogPath, normLf(ogNext));
  console.log(`Wrote README.md (${readme.length} chars, ${data.total} providers, ${data.reviewTracks.length} reviews, year=${DISPLAY_YEAR}).`);
}
