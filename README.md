# California Farms India — Fresh Produce E-Commerce Platform (`zomical.com`)

Full-stack farm-to-table e-commerce storefront, admin operations portal, and AI-powered WhatsApp shopping assistant built for **California Farms India** (Nagpur, India).

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started (Local Development)](#getting-started-local-development)
- [Environment Variables & Edge Function Secrets](#environment-variables--edge-function-secrets)
- [Edge Functions Reference](#edge-functions-reference)
- [Deployment Guide](#deployment-guide)
- [Security & Operational Notes](#security--operational-notes)

---

## Architecture Overview

```mermaid
flowchart LR
  User["Customer / Admin Browser<br/>(zomical.com)"] -->|Static SPA| Hostinger["Hostinger (dist/ in public_html)"]
  User -->|REST / Auth / Storage / Functions| Proxy["Cloudflare Worker<br/>(api.zomical.com)"]
  Proxy -->|Cached Public Reads & Proxied API| Supabase["Supabase Backend"]
  Supabase --> DB["PostgreSQL + Row Level Security"]
  Supabase --> Auth["Supabase Auth + Custom PBKDF2 Auth"]
  Supabase --> Storage["Supabase Storage (product-images)"]
  Supabase --> Functions["27 Deno Edge Functions"]
  Functions --> Razorpay["Razorpay Payments"]
  Functions --> Resend["Resend Transactional Email"]
  Functions --> Meta["Meta WhatsApp Cloud API"]
  Functions --> Gemini["Google Gemini (@google/genai)"]
  Functions --> WorkersAI["Cloudflare Workers AI (FLUX.1)"]
```

---

## Key Features

### Customer Storefront
- **Live Produce Catalog & Search:** Category/subcategory sidebar filtering, instant search, variant weight/pack selection (`src/hooks/useProductVariants.ts`), discount pricing badges, bestseller/fresh-today tags, and resilient image loading (`ResilientProductImage`).
- **Scheduled Delivery & Distance Pricing:** Configurable farm order days and delivery slots (`site_settings`), Leaflet + OpenStreetMap / geolocation distance calculation, and zone-based delivery charges (`delivery_zones`) with free-delivery thresholds.
- **Cart, Checkout & Order Tracking:** Persistent local cart, online payment via Razorpay with server-side HMAC verification (`verify-razorpay-payment`), pre-order reservations for upcoming seasonal produce, order history, and self-service cancellation RPC (`cancel_customer_order`).
- **Farm Experiences & Enquiries:** School farm visit booking form (`SchoolVisits`) and farmer solutions enquiry portal (`Farmers`).

### Admin Portal (`/admin`)
- **Catalog & Inventory Management:** Manage products, weight variants, stock levels, categories, promotional banners, and AI product image generation via Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`).
- **Order & Pre-Order Operations:** Status workflow updates synced cleanly with email & WhatsApp notifications, offline customer management, and sales analytics/reporting.
- **Storefront & WhatsApp Bot Controls:** Configure order days, delivery zones, navigation links, social links, bot settings, FAQs, and direct WhatsApp customer replies (`whatsapp-admin-send`).

### WhatsApp Shopping Assistant (`whatsapp-webhook`)
- Multi-language support (English, Hindi, Marathi) powered by the official `@google/genai` SDK (`gemini-3.5-flash-lite` for shopping/tool conversations and `gemini-3.6-flash` for lightweight FAQ/greeting turns).
- Interactive menu browsing, live product card dispatches, distance checks, and automated Razorpay payment links.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 5 (`@vitejs/plugin-react-swc`) |
| **UI & Styling** | Tailwind CSS, shadcn/ui, Radix UI primitives, Lucide icons |
| **Data & State** | TanStack React Query v5, React Context (`AuthContext`, `CartContext`), Zod + React Hook Form |
| **Maps** | Leaflet (`GoogleMapsLocationPicker`) |
| **Edge Proxy & CDN Cache** | Cloudflare Workers ([`cloudflare/supabase-proxy-worker.js`](cloudflare/supabase-proxy-worker.js)) |
| **Backend & Database** | Supabase PostgreSQL (RLS), Auth, Storage (`product-images`), Deno Edge Functions |
| **Payments & Comms** | Razorpay API, Resend API, Meta WhatsApp Cloud API (v21.0) |
| **AI Services** | Google Gemini (`@google/genai`), Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) |

---

## Project Structure

```text
cali-farm-fresh/
├── cloudflare/
│   └── supabase-proxy-worker.js   # ISP-bypass proxy & edge cache Worker (api.zomical.com)
├── public/                        # Static assets, .htaccess, _redirects, robots.txt, sitemap.xml
├── src/
│   ├── components/                # UI sections, admin panels, product cards, cart drawer
│   ├── contexts/                  # AuthContext (custom + GoTrue auth) & CartContext
│   ├── hooks/                     # React Query hooks (products, variants, orders, categories, settings)
│   ├── integrations/supabase/     # Typed Supabase client & generated database types
│   ├── lib/                       # Fetch proxy interceptor, network retry, image URL proxy, connectivity bus
│   └── pages/                     # Storefront, ProductDetail, Checkout, Orders, Admin, Auth, SchoolVisits, Farmers
├── supabase/
│   ├── config.toml                # Supabase project & Edge Function JWT configuration
│   ├── functions/                 # 27 Edge Functions + shared auth/password helpers (_shared/)
│   └── migrations/                # PostgreSQL schema, storage buckets, RLS policies & RPC migrations
├── .env.example                   # Frontend environment template
└── vite.config.ts                 # Vite build & dev server config (port 8080)
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** >= 18 and **npm**
- **Supabase CLI** (for database migrations and Edge Function deployments)

### 1. Install Dependencies
```bash
git clone https://github.com/voyagerobotics/cali-farm-fresh.git
cd cali-farm-fresh
npm install
```

### 2. Configure Environment Variables
Copy the template into `.env` (gitignored) and populate your Supabase project values:
```bash
cp .env.example .env
```
> If running locally before configuring a custom proxy domain, leave `VITE_SUPABASE_PROXY_URL` empty in `.env` or set `VITE_SUPABASE_PROXY_URL=""` in `.env.development.local`.

### 3. Run Locally & Verify
```bash
# Start Vite dev server on http://localhost:8080
npm run dev

# Type-check and lint
npx tsc --noEmit
npm run lint

# Build production bundle into dist/
npm run build
```

---

## Environment Variables & Edge Function Secrets

### Client Variables (`.env`)
| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_SUPABASE_PROJECT_ID` | Yes | Supabase project reference ID |
| `VITE_SUPABASE_URL` | Yes | Direct Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Public anon/publishable client key |
| `VITE_SUPABASE_PROXY_URL` | Optional | Cloudflare Worker proxy base URL (e.g. `https://api.zomical.com`) |

> Never store secret/service-role keys in `.env` or any `VITE_*` variable.

### Supabase Edge Function Secrets
Configure secrets via Supabase Dashboard (**Edge Functions → Secrets**) or CLI (`supabase secrets set KEY=value`):

| Secret | Used By | Purpose |
| :--- | :--- | :--- |
| `RAZORPAY_KEY_ID` | Payment & WhatsApp functions | Razorpay merchant Key ID |
| `RAZORPAY_KEY_SECRET` | `verify-razorpay-payment`, `whatsapp-webhook` | Razorpay order creation & HMAC signature verification |
| `RESEND_API_KEY` | Order, OTP & Alert email functions | Sending transactional emails via `zomical.com` |
| `WHATSAPP_ACCESS_TOKEN` | WhatsApp webhook, admin send, alerts | Meta WhatsApp Cloud API permanent System User token |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp webhook, admin send, alerts | Meta WhatsApp Business phone number ID |
| `WHATSAPP_APP_SECRET` | `whatsapp-webhook` | Optional HMAC-SHA256 `X-Hub-Signature-256` payload verification |
| `WHATSAPP_VERIFY_TOKEN` | `whatsapp-webhook` | Webhook verification challenge token |
| `GEMINI_API_KEY` | `whatsapp-webhook` | Google Gemini API key (`@google/genai`) |
| `CLOUDFLARE_ACCOUNT_ID` | `generate-product-image` | Cloudflare account ID for Workers AI |
| `CLOUDFLARE_API_TOKEN` | `generate-product-image` | Cloudflare API token scoped to Workers AI |
| `CRON_SECRET` | Internal/scheduled functions | Bearer/`x-cron-secret` protection for internal jobs |

---

## Edge Functions Reference

| Category | Functions |
| :--- | :--- |
| **Auth & Security** | `custom-sign-in`, `custom-sign-up`, `send-password-reset-otp`, `verify-password-reset-otp`, `api-proxy` |
| **Payments & Delivery** | `create-razorpay-order`, `verify-razorpay-payment`, `check-pending-payments`, `calculate-delivery-distance` |
| **Orders & Notifications** | `update-order-status`, `send-order-confirmation`, `send-order-status-update`, `send-preorder-confirmation`, `send-preorder-status-update`, `notify-preorder-available`, `send-refund-notification`, `send-weekly-reminder` |
| **WhatsApp Integration** | `whatsapp-webhook`, `whatsapp-admin-send`, `whatsapp-profile-sync`, `send-whatsapp-order-update` |
| **Store Ops & AI** | `generate-product-image`, `send-farm-visit-booking`, `send-farmer-enquiry`, `send-sales-report`, `send-critical-error-alert`, `uptime-monitor` |

Shared authentication, CORS, and salted PBKDF2-SHA256 password utilities live under [`supabase/functions/_shared/`](supabase/functions/_shared/).

---

## Deployment Guide

1. **Apply Database Migrations & Deploy Functions:**
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push
   supabase functions deploy --project-ref <your-project-ref>
   ```
2. **Deploy Cloudflare Proxy Worker:**
   - Upload [`cloudflare/supabase-proxy-worker.js`](cloudflare/supabase-proxy-worker.js) to your Cloudflare Worker routed at `api.zomical.com/*` with `SUPABASE_ORIGIN` set to your Supabase URL.
3. **Build & Publish Static Bundle (Hostinger):**
   - Run `npm run build` with production `.env`.
   - In Hostinger File Manager (`public_html`), remove old `assets/` and `img/` folders and upload all contents of `dist/` (including `.htaccess`).
   - Do **not** click the Git `Deploy` button in Hostinger File Manager after manual upload.
4. **Promote Initial Admin Account:**
   - Register via `/auth`, then set `role = 'admin'` for that user in `public.user_roles`.

---

## Security & Operational Notes

- **Uptime Monitoring:** Avoid scheduling high-frequency internal database cron loops; prefer external synthetic checks against the live storefront while preserving change-only / 15-minute heartbeat persistence (`uptime_monitor_state`).
- **Authentication:** Custom passwords are stored as salted `PBKDF2-SHA256` (100,000 iterations) digests via [`_shared/passwords.ts`](supabase/functions/_shared/passwords.ts), with constant-time comparison and automatic upgrade from legacy hashes.
- **Authorization & RLS:** Sensitive admin Edge Functions enforce server-side admin role checks via [`_shared/auth.ts`](supabase/functions/_shared/auth.ts). Public storefront inserts validate caller identity and safe defaults; `site_settings` exposes only the `default` row publicly and `stock_notifications` are restricted to administrators.
