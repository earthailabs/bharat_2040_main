# Deploying bharat2040.com from this repo

This repository has **two** Cloudflare targets. Other routes on `bharat2040.com` (`/platform*`, `/ai-business-karo/*`, streaming workers, and so on) are **not** in this repo and must not be changed when you deploy.

| URL | Cloudflare resource | Source in repo |
|-----|---------------------|----------------|
| `https://bharat2040.com/` (root) | Pages project **`bharat2040-main-migration`** (direct upload, branch `main`) | Repo **root** (everything listed below) |
| `https://bharat2040.com/health-guru/*` | Worker **`health-guru-site`** | **`site/public/`** via Wrangler |

## 1. Root homepage (Health Guru member site)

Upload the following paths from the repository root to **`bharat2040-main-migration`** (production):

- `index.html`, `styles.css`, `app.js`
- `demo.html`, `demo.js`, `demo.css`, `demo-base.css`
- `assets/` (all images)
- `_redirects` (short links such as `/health-guru-slides` → `/health-guru/slides/`)
- `functions/api/register.js` (Pages Function for the waitlist form)

**Waitlist backend:** The form POSTs to `/api/register`. On Cloudflare Pages, bind a KV namespace named **`REGISTRATIONS`**. If KV is not bound, the function returns 503 and the site shows the call-us fallback (by design).

**Local preview:**

```bash
python3 server.py
# open http://127.0.0.1:8766/
```

`server.py` only simulates `/api/register` into `data/registrations.json` (gitignored). It is not deployed to Cloudflare.

**Pages upload (dashboard):** Cloudflare dashboard → Workers & Pages → **bharat2040-main-migration** → Create deployment → drag the folders/files above (or zip them with `index.html` at the top level).

**Wrangler Pages (CLI alternative):**

Run `wrangler pages deploy` **from inside the upload folder** (repo root), not from a parent path, so `functions/` is bundled as Pages Functions:

```bash
cd /path/to/bharat_2040_main
npx wrangler pages deploy . --project-name=bharat2040-main-migration --branch=main
```

Exclude `site/`, `DEPLOY.md`, `server.py`, and `.git` from the upload bundle if you deploy manually. Always include **`_redirects`** in the Pages upload (dashboard drag-and-drop or the deploy directory above).

## 2. Health Guru worker (`/health-guru/*`)

From the `site/` directory:

```bash
cd site
npx wrangler deploy
```

This uses `site/wrangler.jsonc`:

- Worker name: `health-guru-site`
- Route: `bharat2040.com/health-guru/*`
- Static assets: `site/public/`

After deploy, check:

- `https://bharat2040.com/health-guru/slides/` (and `/health-guru-slides` on Pages) **302 to the deck PDF**, which opens in the browser PDF viewer (`Content-Disposition: inline` via `site/public/_headers`). The HTML slide viewer (`index.html` with Download / Back buttons) is **not** served at those URLs anymore.
- `https://bharat2040.com/health-guru/` (hub links)

**Slides asset on the worker:** `site/public/health-guru/slides/Health_Guru_Deck_8_Slides.pdf`, plus `site/public/_redirects` and the PDF header block in `site/public/_headers`. PNGs and `index.html` remain in the repo for reference but public slide URLs redirect to the PDF.

## 3. Verify untouched paths

Do not deploy anything from this repo to routes outside the table above. After both deploys, smoke-test:

- `https://bharat2040.com/` (member homepage)
- `https://bharat2040.com/health-guru/slides/`
- `https://bharat2040.com/platform*` (unchanged)
- `https://bharat2040.com/ai-business-karo/*` (unchanged)

## INFRA note

`uploads/INFRA_REGISTRY.md` in agent inputs is a historical note. **This repo** is the source for the member homepage (Pages) and `/health-guru/*` (Worker). Other properties remain on their existing workers or Pages projects.