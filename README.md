# فروشگاه اینترنتی بلو هوم | BLUE HOME E-commerce Platform

A complete, production-ready, database-driven Persian (RTL) e-commerce platform for
**BLUE HOME**, a home-appliance and electronics store. Built with Next.js 16 (App Router),
TypeScript, Tailwind CSS 4, shadcn/ui and Prisma.

> The store sells through **phone price-inquiry** — no numeric prices are shown anywhere
> in the customer UI. The shopping cart converts into a **purchase inquiry** that the
> seller manages from the admin dashboard.

---

## 1. Implemented features

### Storefront (public, RTL, Persian, IRANYekan font)
- Two-row sticky header: logo, live search with suggestions (products/categories/brands),
  auth-aware actions (login/register, cart badge, favorites, account dropdown), 7-item
  navigation row, elegant mobile drawer.
- Homepage sections in order: circular **Stories** (fullscreen viewer with progress bars,
  auto-advance, video support, keyboard nav) → **Hero slider** (desktop/mobile images,
  autoplay, dots/arrows) → **Quick-access shortcuts** (daily deals, best sellers, offers,
  new arrivals, discounts, popular — admin-managed links) → **Featured products** →
  **Categories** → **Video gallery** (modal player) → **Store advantages** → **Footer**
  (3 columns + copyright, sticky bottom).
- Catalog: `/products` (search, category/brand/flag filters, sort, pagination),
  product detail (gallery, specs table, features, availability, related products,
  JSON-LD), `/categories`, `/brands`, `/offers`, `/best-sellers`, `/new-arrivals`,
  `/daily-deals`, `/buying-guide`, `/about`, `/contact`.
- Product badges: پیشنهاد ویژه / جدید / پرفروش / محبوب / discount label.
- **"قیمت فقط با تماس"** everywhere instead of prices.
- Floating **contact-seller** button (fixed bottom-right, mobile-safe-area aware) opening
  a validated contact modal (guest + logged-in submissions, unique tracking code).
- SEO: per-page metadata, Open Graph, dynamic `sitemap.xml`, `robots.txt`, JSON-LD.

### Customer area (`/account`, protected)
- Dashboard with stat cards, profile editing (name + phone change requiring password
  verification), password change (revokes other sessions).
- **Quote cart**: add/remove, quantity stepper, submit purchase inquiry with note →
  tracking code, cart auto-clears, synced to DB per user.
- Favorites list, My Requests (purchase inquiries + contact requests with status).

### Seller dashboard (`/admin`, protected)
- Separate admin login (`/admin/login`), bootstrap via `ADMIN_PHONE` / `ADMIN_PASSWORD`,
  **forced first-login password change**, audit logging of admin actions.
- Overview: 8 stat cards, 14-day trend chart, latest requests.
- Full CRUD: products (gallery upload, specs/features editors, flags, slug auto-gen),
  categories, brands, banners (desktop/mobile images), stories (image/video, expiry),
  videos (uploads or external URLs).
- Promotions manager: 6 sections (featured/best-seller/daily-deal/special-offer/
  new-arrival/popular) with per-product toggles + ordering.
- Customers manager (search, detail with their requests, enable/disable with session
  revocation — passwords never exposed).
- Contact-request manager & purchase-inquiry manager: filters (status/date/search),
  status workflow (NEW → IN_PROGRESS → ANSWERED → CLOSED), seller notes, internal notes.
- Site settings: contact info, about us, footer, quick links editor, social links,
  buying-guide entries — instantly live on the public site.
- Secure media uploader (`/api/upload`): MIME/extension whitelist, size limits
  (5 MB images / 60 MB videos), sharp-based optimization for large images.

### Security
- scrypt (N=16384) password hashing, opaque DB-backed sessions in httpOnly
  SameSite cookies (`Secure` when `COOKIE_SECURE=true`), server-side role checks on
  every admin route + API, Next.js `proxy` (middleware) edge guard, Zod validation
  with Persian messages, rate limiting (login/register/contact/inquiries), CSRF origin
  checking, brute-force-safe generic login errors, XSS-safe React rendering, Prisma
  parameterized queries, audit logs for admin actions, security response headers.

---

## 2. Project structure

```
src/
├── app/
│   ├── layout.tsx                  # RTL root layout, metadata, IRANYekan font
│   ├── globals.css                 # design tokens, font-face, typography system
│   ├── (site)/                     # public storefront (header/footer/floating CTA)
│   │   ├── page.tsx                # homepage (stories→hero→quick links→…)
│   │   ├── products/               # listing + [slug] detail
│   │   ├── categories/ brands/     # listing + [slug]
│   │   ├── offers/ best-sellers/ new-arrivals/ daily-deals/
│   │   ├── buying-guide/ about/ contact/
│   │   ├── login/ register/
│   │   └── account/                # customer dashboard (layout, profile, cart,
│   │                               #   favorites, requests)
│   ├── admin/
│   │   ├── login/                  # standalone admin login
│   │   └── (dashboard)/            # guarded shell: overview, products, categories,
│   │                               #   brands, banners, stories, videos, promotions,
│   │                               #   customers, contact-requests,
│   │                               #   purchase-inquiries, settings
│   ├── api/                        # REST route handlers (see §4)
│   ├── sitemap.ts  robots.ts
├── components/
│   ├── site/                       # header, footer, logo, hero, stories, quick links,
│   │                               #   video gallery, advantages, floating contact
│   ├── shop/                       # product card/grid, gallery, pagination, price-call
│   ├── auth/                       # login/register forms
│   ├── account/                    # account nav, profile forms, cart view
│   ├── admin/                      # shell, resource manager engine, configs, uploads,
│   │                               #   managers for customers/requests/settings
│   └── ui/                         # shadcn/ui (New York) component library
├── lib/                            # PostgreSQL client, sessions, auth guards, rate limits,
│                                   #   validation, product queries, admin resources, settings
├── proxy.ts                        # edge redirect guard (Next 16 proxy convention)
prisma/
├── schema.prisma                   # PostgreSQL schema (23 models)
├── migrations/                     # versioned PostgreSQL migrations
└── seed.ts                          # idempotent admin + starter catalog seed
public/
├── fonts/IRANYekanXFaNum-Regular.woff2
└── uploads/                        # static seed media; runtime uploads currently use local disk
scripts/                            # Vercel build, seed images, safe PostgreSQL cleanup
```

---

## 3. Database setup (PostgreSQL / Prisma Postgres)

PostgreSQL is now the only supported database for this deployment. The project is
configured for the Prisma Postgres resource connected through the Vercel Marketplace.
The committed migration creates all tables, indexes, unique constraints, and relations.

### Vercel setup

1. In Vercel, open **Storage / Marketplace Integrations** and connect the Prisma
   Postgres resource to the **BLUE HOME Vercel project linked to this repository**. Make sure the Production
   environment is selected (and Preview too if you use preview deployments).
2. Confirm the current Prisma Postgres integration has injected `DATABASE_URL` (direct)
   and `DATABASE_URL_POOLED` (pooled). The application uses the pooled URL for runtime
   queries; Prisma CLI and migrations use the direct `DATABASE_URL`.
3. Redeploy. The build command runs `prisma generate`, `prisma migrate deploy`, and
   then `next build`. It does not run destructive schema pushes or seed demo accounts.

### Local setup

Copy `.env.example` to `.env` and provide PostgreSQL connection strings. For a local
PostgreSQL instance, `DATABASE_URL` and `DATABASE_URL_POOLED` can point to the same URL.
For Prisma Postgres, use the direct URL for `DATABASE_URL` and the pooled URL for
`DATABASE_URL_POOLED`.

```bash
bun install
bun run db:deploy       # apply committed migrations to PostgreSQL
bun run db:seed         # optional starter catalog + 80 buying guides
bun run dev
```

Useful database commands:

```bash
bun run db:generate     # regenerate Prisma Client
bun run db:deploy       # apply committed migrations (production-safe)
bun run db:push         # development-only schema sync; no --accept-data-loss
bun run db:migrate      # create a migration during development
bun run db:seed         # create starter catalog and buying guides
bun run db:studio       # inspect the connected database
```

The build intentionally uses `prisma migrate deploy`; do not use `prisma migrate dev`
or `prisma db push --accept-data-loss` against the production database.

## 4. Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Direct PostgreSQL URL. Used by Prisma CLI and migrations. |
| `DATABASE_URL_POOLED` | Optional pooled PostgreSQL URL for serverless application traffic. If absent, the app falls back to `DATABASE_URL`. |
| `ADMIN_PHONE` | Initial administrator mobile number (`09xxxxxxxxx`). |
| `ADMIN_PASSWORD` | Unique initial admin password, at least 12 characters. Must be changed on first login. |
| `SEED_DEMO_CUSTOMER` | Optional; set to `true` only when a demo customer is intentionally required in production. |
| `COOKIE_SECURE` | Keep `true` on HTTPS deployments. |
| `NEXT_PUBLIC_APP_URL` | Canonical public HTTPS origin used for metadata, canonical links, robots.txt, and sitemap.xml. |

For production, set `NEXT_PUBLIC_APP_URL` to the site's primary HTTPS domain (for example, `https://shop.example.com`, without a path). If it is not set on Vercel, the app falls back to Vercel's production URL environment variable and then the deployment URL. On other production hosts, set this variable explicitly so canonical URLs and the sitemap never point to localhost.

The app also recognizes legacy Vercel/Neon variable names (`POSTGRES_URL_NON_POOLING`,
`POSTGRES_URL`, `POSTGRES_PRISMA_URL`, and `PRISMA_DATABASE_URL`) as fallbacks. For a
new Prisma Postgres Marketplace resource, use the automatically created `DATABASE_URL`
and `DATABASE_URL_POOLED` values; do not paste credentials into source files.

## 5. Administrator initialization

1. Set a real `ADMIN_PHONE` and a unique `ADMIN_PASSWORD` (at least 12 characters) in
   Vercel Environment Variables or `.env`; never commit real values.
2. Run `bun run db:seed` once after migrations. It creates the admin and starter content.
   In production, the demo customer is skipped unless `SEED_DEMO_CUSTOMER=true`.
3. Open `/admin/login`, sign in with those credentials.
4. The dashboard requires a password change on the first login. Admin actions are
   recorded in the `AuditLog` table.

Customers can never escalate: registration always creates `role = CUSTOMER`, admin pages
re-check the role server-side (layouts + every admin API returns 403 otherwise), and
disabling a customer instantly revokes their sessions.

---

## 6. Local development commands

```bash
bun install
bun run db:deploy       # apply the PostgreSQL schema
bun run db:seed         # seed the admin + starter content (set admin env vars first)
bun run dev             # http://localhost:3000
bun run lint
```

The development seed creates a demo customer for local testing. It is skipped for
production unless `SEED_DEMO_CUSTOMER=true` is explicitly set. The initial admin is
created only when a valid `ADMIN_PHONE` and unique `ADMIN_PASSWORD` (12+ characters)
are provided.

## 7. Production deployment

1. Connect the Prisma Postgres Marketplace resource to the Vercel project and enable
   `DATABASE_URL` for Production. Use `DATABASE_URL_POOLED` for runtime traffic when
   the integration provides it.
2. Set `ADMIN_PHONE`, `ADMIN_PASSWORD` (12+ characters), `NEXT_PUBLIC_APP_URL`, and
   `COOKIE_SECURE=true` in Vercel Environment Variables.
3. Redeploy. The custom build script generates Prisma Client, applies committed
   PostgreSQL migrations, builds Next.js, and prepares `.next/standalone`.
4. Link your local folder with `vercel link`, pull the Production environment with
   `vercel env pull .env --environment=production`, then run `bun run db:seed` once to
   create the initial administrator and starter content. Do not seed on every deployment.
   Keep `.env` private and never commit it.
5. Replace placeholder contact information and sample assets from the admin dashboard.
   Uploaded media currently uses local disk; use object storage (S3/R2) for durable
   uploads across Vercel deployments. The seed assets in `public/uploads/seed` are
   static project files and are included in each deployment.

The public storefront and sitemap are rendered dynamically so database-backed content
is not queried during the static build. This also makes dashboard edits visible without
waiting for a static revalidation window.

## 8. Existing application features

The following functionality is present in the project source. It was not re-tested
end-to-end as part of this PostgreSQL/Vercel packaging pass.

- Registration (validation, duplicate-phone 409), login (generic errors + rate limits),
  logout, password change, profile edit with password verification.
- Role security: customer session → admin pages redirect; customer token → admin APIs 403;
  no-session → upload 403; wrong password 401.
- Cart add/increase/remove, purchase inquiry submission (code returned, cart cleared),
  My Requests shows items + status, favorites toggle + list.
- Contact modal submission (guest) with tracking code; admin sees it, can change status
  and add internal notes; purchase inquiries support seller notes + notes.
- Admin: forced first-login password change, dashboard stats/chart, product
  create/edit/delete (with confirmation dialog), promotions toggles + ordering,
  customers disable, settings save (quick links live on the homepage).
- Search suggestions, filters/sort/pagination on `/products`, 404 on unknown slugs.
- Responsive layout (390 px & 1440 px) and sticky footer on short and long pages.

## 9. Known limitations / next steps

- The app now targets PostgreSQL only. The old local SQLite database is intentionally
  not bundled because it contains account/session data. Seed scripts recreate the
  starter catalog (brands/categories) and 80 buying guides, but do not migrate old
  user accounts, sessions, audit logs, or customized settings.
- The optional `scripts/cleanup-store-data.ts` utility is manual-only. It requires
  `pg_dump` and a direct PostgreSQL connection URL; it creates a database backup and
  JSON export before deleting selected store content. It is never run during build.
- File uploads are local-disk; swap for object storage in multi-instance deployments.
- Rate limiting is in-memory (single-node); use Redis for horizontal scaling.
- SMS verification for phone changes is not wired (a gateway is not provided); phone
  changes currently require the current password + uniqueness check.
- Seed images/videos/sample content are placeholders clearly marked in the admin UI
  and must be replaced with the store owner's real media and information.
- Only the Regular weight of IRANYekanX was supplied; heavier weights are synthesized
  by the browser until additional font files are provided (the `@font-face` block in
  `globals.css` is ready for them).
