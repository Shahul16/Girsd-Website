# GIRSD Digital Platform

**Global Innovation for Research and Skills Development** — official website and member platform
**Production domain:** [www.globalrsd.co.uk](https://www.globalrsd.co.uk)

| | |
|---|---|
| **Owner** | Q TECH PRIVATE LTD (England & Wales, Company No. 15754767), trading as GIRSD |
| **Registered office** | 23 Kinnaird Avenue, Bromley BR1 4HG, England |
| **Stack** | Next.js 15 (App Router) · React 19 · TypeScript 5 · Tailwind CSS 3 |
| **Infrastructure** | Railway (hosting & CI/CD) · Supabase (auth & PostgreSQL) · Stripe (payments) · Resend (transactional email) |
| **Status** | Production-ready · All integrations live-capable |

---

## 1. Overview

The GIRSD Digital Platform is the institute's online presence: a public marketing and information site, checkout for conference tickets, CPD course enrolments and annual memberships, and a member area. Owner-managed content and media are stored in Supabase and edited through the protected administration panel.

The platform is engineered for a small operations team: a single hosted service, managed third-party providers on free or usage-based tiers, and no servers to maintain.

## 2. Capability Summary

### Public website
- **Home** — animated hero, live countdown to the next conference, key statistics, services overview, partner marquee, accreditation trust badges
- **About** — vision & mission, founder profile, committees, CSR and publications
- **Events** — conference catalogue with detail pages (agenda, speakers, tiered ticketing £99–£399)
- **Courses** — six certified CPD courses with syllabus, assessment and certification detail
- **Awards** — individual and institutional categories with online nomination (incl. document upload)
- **Membership** — Student / Academic / Industry tiers with a benefits comparison table
- **Careers** — open positions, employer value proposition and an online application form with CV upload
- **News, Contact, Partner With Us** and a **public certificate verification** service
- **Legal suite** — Terms, Privacy (UK GDPR), Refund & Cancellation, Data Protection

### Commerce & member services
- **Stripe Checkout** for tickets, courses and memberships — PCI handled entirely by Stripe; prices computed server-side; automatic member discounts (10% conferences / 5% courses) verified against the database
- **Order ledger** written by Stripe webhook into PostgreSQL; surfaced live on the member dashboard
- **Member accounts** — email/password plus Google, Microsoft and Apple single sign-on (Supabase Auth); password reset by secure email link
- **Member dashboard** — profile, tickets, enrolments, membership status, renewal and cancellation

### Operations
- **Admin panel** (`/admin`) — protected content and media management, business database browser, and membership/award/enquiry workflow actions
- **Lead routing** — general enquiries are recorded in Supabase and delivered by email with reply-to set to the enquirer and attachments preserved
- **Trust & accreditation badges** — CPD Provider, ICO Registered and UKRLP Registered, rendered site-wide with registration numbers; official artwork auto-detected when placed in `public/accreditations/`

### Engineering quality
- Static generation for all content pages; per-page metadata, Open Graph, `sitemap.xml`, `robots.txt`
- WCAG-AA-oriented: semantic landmarks, skip link, visible focus states, `prefers-reduced-motion` support
- No client-side animation libraries; CSS/IntersectionObserver only
- Brand system: navy `#14213D` / gold `#C9A227`, Playfair Display headings, Inter body

## 3. Architecture

```
Visitor ──▶ Railway (Next.js 15, SSG + API routes)
                 │
                 ├── Supabase ──── Auth (email, Google, Microsoft, Apple)
                 │                 PostgreSQL: orders · applications · CMS · enquiries
                 │                 Storage: owner-managed public site media
                 ├── Stripe ────── Hosted Checkout ──▶ webhook ──▶ orders table
                 └── Resend ────── Enquiry and application email delivery
```

Design principles: card data never touches the application (Stripe-hosted checkout); all pricing and discount decisions are made server-side; database writes occur only through the service role (webhook and audited API routes) with row-level security governing member reads.

## 4. Getting Started (Local Development)

**Prerequisites:** Node.js 20+ and npm.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

The site runs locally without any environment variables; integration-dependent features (login, payments, forms) return clear "not configured" messages until keys are supplied via `.env.local`.

## 5. Environment Configuration

Environment variables and provider setup steps are documented in **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** — the authoritative go-live runbook.

| Group | Variables |
|---|---|
| Administration | `ADMIN_KEY` |
| Email (Resend) | `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL` |
| Auth & database (Supabase) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` |
| Payments (Stripe) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |

Database setup: run [`supabase/schema.sql`](./supabase/schema.sql), then apply each migration that has not already been run, in order: `20261123_email_verification.sql`, `20261123_awards_workflow.sql`, `20261127_site_management.sql`, `20261127_awards_admin_review.sql`, `20261127_awards_registration_fee_update.sql`, `20261128_cto_workflow_hardening.sql`, `20261129_admin_authentication.sql`, `20261201_admin_allowlist.sql`, and `20261202_single_admin_account.sql`. Only `shahulofficial16@gmail.com` is active as a CMS admin; the account must also exist in Supabase Auth, since migrations do not create Auth users or passwords.

Admin password-reset links are generated by Supabase Auth and sent through Resend. Configure `RESEND_API_KEY` and a verified `LEAD_FROM_EMAIL`; Supabase SMTP is not used for these reset emails.

## 6. Deployment

The platform deploys as a single Railway service connected to this repository; source-code pushes build and release automatically. CMS content updates are stored in Supabase and do not require a deployment. Custom-domain and DNS steps, provider console configuration (Supabase, Stripe, Resend, Google Cloud, Microsoft Entra) and go-live verification are covered in [SETUP_GUIDE.md](./SETUP_GUIDE.md).

## 12. Development tooling & CI/CD

The repository now includes a **full development pipeline**:

* **GitHub Actions CI** – runs on every push and pull‑request. The workflow (`.github/workflows/ci.yml`) performs:
  - ESLint linting (`npm run lint`)
  - TypeScript type‑checking (`npm run typecheck`)
  - Unit‑test placeholder (`npm test` – easy to replace with real tests)
  - Production build (`npm run build`)
  - Caches `node_modules` for faster runs.
* **Vercel deploy workflow** – (`.github/workflows/deploy.yml`) automatically triggers a production deployment to Vercel when `main` is updated.
* **Pre‑commit hooks** – Husky + lint‑staged enforce formatting (`prettier`) and lint‑fixes before any commit is created, keeping the codebase consistently styled.
* **PR template & auto‑labeler** – a pull‑request template ensures every PR includes a description, related issue links, and a checklist. The auto‑labeler workflow automatically adds labels based on changed paths.

These additions streamline onboarding, guarantee that every change passes lint/type checks, and keep the repository clean.

## 7. Content & Data Management

| Task | Where |
|---|---|
| Events, courses, awards, news, pages, careers, memberships, promotions | `/admin` panel |
| Site settings and hero slides | `/admin` panel |
| Company details, contact, accreditation numbers | `/admin` panel; defaults in `src/lib/site.ts` |
| Issue a verifiable certificate | Supabase → Table Editor → `certificates` |
| Review orders | Supabase → `orders` (mirrors Stripe Dashboard) |
| Official accreditation artwork | Drop files in `public/accreditations/` (`cpd`/`ico`/`ukrlp` + `.png .svg .webp .jpg`) |

## 8. Security Posture

- Payment card data is processed exclusively by Stripe (SAQ-A scope); webhook signatures verified on every event
- Authentication delegated to Supabase Auth; OAuth secrets held in provider consoles, never in this codebase
- Row-level security on all tables; the service-role key is server-only and never shipped to the browser
- Admin actions require an expiring HttpOnly session derived from `ADMIN_KEY`; content writes use the server-only Supabase service role
- Enquiry endpoints validate input, cap attachment size (10 MB) and include bot honeypots
- No secrets are committed to the repository; configuration is injected via Railway variables

## 9. Known Scope Boundaries

- Membership is billed as a one-off annual payment (12 months from purchase); automatic Stripe subscription renewal is a planned enhancement
- Apple sign-in activates once the organisation's Apple Developer Programme enrolment (US$99/yr) completes — the integration is already coded
- Live card payments require completion of Stripe's standard business verification for Q TECH PRIVATE LTD

## 10. Repository Structure

```
src/
  app/                    Pages (App Router) + API routes
    api/lead              Enquiry & application email delivery (Resend)
    api/checkout          Stripe session creation (server-side pricing)
    api/stripe/webhook    Order recording (signature-verified)
    api/admin/*           Content, media, database and workflow administration
    api/verify-certificate  Public certificate lookup
    careers/              Careers page & application form
    forgot-password/ · reset-password/   Credential recovery flows
  components/             UI system (Header, Footer, TrustBadges, forms…)
  content/                Editable JSON collections (admin-managed)
  lib/
    auth.tsx              Supabase auth context (session, OAuth, orders)
    supabase.ts           Browser client
    server/supabase-admin.ts  Service-role client (server only)
    site.ts               Brand, company & registration constants
    data/                 Events, courses, memberships, careers, people
supabase/schema.sql       Business database schema & RLS policies
supabase/migrations/      CMS, enquiry and storage migrations
SETUP_GUIDE.md            Go-live runbook (accounts, variables, consoles)
```

## 11. Support & Maintenance

For technical queries regarding this platform, contact the institute at **info@globalrsd.co.uk**.

---

© Q TECH PRIVATE LTD. All rights reserved. "GIRSD" and the Global Innovation for Research and Skills Development identity are property of the owner. This repository is proprietary; no licence is granted for reuse or redistribution.

*Platform designed & built by [Shahul Hameed](https://www.linkedin.com/in/shahul-hameed16/).*
