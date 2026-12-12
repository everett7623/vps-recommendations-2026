# 每日同步设置（Sync Setup）

本仓库每天自动从私有仓库 `everett7623/vpsknow` 同步 VPS 数据，生成 `data/vps.json` 与 `README.md`，有变化才提交。

## 工作流

`.github/workflows/sync.yml`，每天 01:37 UTC（09:37 Asia/Shanghai）运行，也可手动 `workflow_dispatch` 触发（支持 dry-run 预览）。

流程：checkout 本仓库 → 校验 Secret → checkout 私有源仓到 `_vpsknow/` → `node scripts/sync-from-vpsknow.js` 解析 `src/data/vpsProviders.ts` 生成 `data/vps.json` → `node scripts/generate-readme.js` 生成 README → `node scripts/validate-json.js` 校验 → 有变化才 commit & push。

## 需要配置的 Secrets

在仓库 **Settings → Secrets and variables → Actions** 添加：

| Secret | 值 | 说明 |
|---|---|---|
| `VPSKNOW_SOURCE_REPO` | `everett7623/vpsknow` | 私有源仓库 |
| `VPSKNOW_SYNC_TOKEN` | 与 airport-recommendations-2026 相同的 Token | 需对私有源仓有只读权限（fine-grained PAT 只给 Contents: Read 即可） |
| `VPSKNOW_SOURCE_REF` | 可选，默认 `main` | 源仓分支/标签 |
| `VPSKNOW_DATA_PATH` | 可选，默认 `src/data/vpsProviders.ts` | 源数据文件路径 |

Token 只存放在 GitHub Secrets 中，不要写进仓库任何文件。

## 本地手动同步

```bash
# 把私有源仓 checkout 或拷贝到 _vpsknow/，确保存在 _vpsknow/src/data/vpsProviders.ts
npm run sync:full   # 生成 data/vps.json + README.md
npm run validate    # 校验数据与 README 是否最新
```

`_vpsknow/` 已在 `.gitignore` 中，不会提交。

## 注意事项

- `README.md` 与 `data/vps.json` 均为生成文件，手工修改会在下次同步时被覆盖。
- 数据修正请改 VPSKnow 源仓的 `src/data/vpsProviders.ts` 并推到 `main`，次日自动同步。
- 同步失败先看 Actions 日志：多为 Secret 缺失/Token 过期或源文件结构变化。
