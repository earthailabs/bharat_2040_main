# Infra registry (repo mapping)

Updated with this repository, Dec 2026.

| Live URL | Host | Source in this repo | Deploy |
|----------|------|---------------------|--------|
| `bharat2040.com/` | Cloudflare Pages **`bharat2040-main-migration`** | Root: member site (`index.html`, `assets/`, `functions/`, demo pages) | Direct upload or `wrangler pages deploy` (see `DEPLOY.md`) |
| `bharat2040.com/health-guru/*` | Cloudflare Worker **`health-guru-site`** | `site/public/` + `site/wrangler.jsonc` | `cd site && npx wrangler deploy` |
| `bharat2040.com/platform*` | Other worker(s) | **Not in this repo** | Do not change from here |
| `bharat2040.com/ai-business-karo/*` | Worker `ai-business-karo-public` (separate repo) | **Not in this repo** | Do not change from here |

Cloudflare account (zone `bharat2040.com`): see `site/wrangler.jsonc` `account_id`.