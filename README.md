# Zento AI

> AI-powered exit-intent overlay and cart recovery engine for WordPress and WooCommerce.

Built by [Zentiq Labs](https://zentiqlabs.com) · GPL-2.0-or-later

---

## Features

- **Exit-Intent Engine** — Vanilla JS modal triggers on desktop mouse boundary and mobile scroll velocity, with `visibilitychange` fallback. Zero render-blocking, ~3 KB gzip.
- **WooCommerce Cart Sync** — Campaign targeting tied to cart state for contextual recovery overlays.
- **REST API** — Namespaced endpoints under `zento/v1/` for campaigns, event tracking, AI generation, and settings.
- **React Admin Dashboard** — Vite 5 + Tailwind CSS 3 dashboard with campaign management, event analytics, and AI copywriter.
- **Cloud SaaS Gateway** — License-key authenticated AI copy generation via `api.zentiqlabs.com`. Free tier runs fully offline with no cloud dependency.

---

## Requirements

| Requirement | Version |
|---|---|
| WordPress | 6.0+ |
| PHP | 8.0+ |
| Node.js | 18+ (dev only) |

---

## Local Development Setup

### 1. Clone the repo

```bash
git clone git@github.com:zentiqlabs/zento-ai.git
cd zento-ai
```

### 2. Build the React admin dashboard

```bash
cd admin
npm install
npm run build
```

Built assets are output to `admin/dist/` and enqueued by WordPress automatically.

### 3. Mount in WordPress

Drop the `zento-ai/` folder into `wp-content/plugins/` and activate from the WordPress admin, or use the included Docker environment:

```bash
cd wp-local
docker compose up -d
```

WordPress runs at `http://localhost:8888`. The plugin folder is live-mounted — PHP changes take effect immediately. Rebuild JS with `npm run build` after React changes.

---

## Project Structure

```
zento-ai/
├── admin/                  # React + Vite admin dashboard
│   ├── src/
│   │   ├── tabs/           # OverviewTab, CampaignsTab, ApiSetupTab
│   │   └── components/     # Badge, Modal, StatCard
│   └── dist/               # Built assets (generated)
├── includes/
│   ├── Api/                # REST controllers (Settings, Campaigns, Track, AI)
│   ├── Database/           # Installer (dbDelta), Cleaner (WP Cron)
│   ├── Services/           # Encryption, TierManager, LicenseManager, AiEngine
│   ├── Admin/              # AdminMenu
│   └── PublicFacing/       # Frontend (public JS/CSS enqueue)
├── public/
│   └── assets/             # Vanilla JS exit-intent engine + CSS
├── wp-local/               # Docker Compose dev environment
├── SAAS_ARCHITECTURE.md    # API payload contracts for api.zentiqlabs.com
└── zento-ai.php            # Plugin entry point
```

---

## SaaS Architecture

See [`SAAS_ARCHITECTURE.md`](SAAS_ARCHITECTURE.md) for full payload contracts covering:

- `POST /v1/license/verify` — tier and feature flag resolution
- `POST /v1/ai/generate` — proxied AI copy generation
- `POST /v1/webhooks/dispatch` — Pro+ webhook fan-out *(planned)*

---

## License

GNU General Public License v2.0 or later. See [`LICENSE`](LICENSE) for details.
