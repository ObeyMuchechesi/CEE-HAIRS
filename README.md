# Cee Hairs — Premium Wigs

**Modern wigs. Unmistakably you.**

A complete MERN + PWA storefront for a premium wig brand: catalogue with filters, search and
sorting, product detail with reviews, a persistent bag, JWT accounts, checkout, order tracking,
and an installable offline-capable PWA.

---

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, axios, lucide-react, react-hot-toast |
| PWA | `vite-plugin-pwa` (Workbox `generateSW`), install prompt, offline shell + runtime caches |
| Backend | Node.js, Express 4, Mongoose 8, JWT, bcrypt, Helmet, CORS, rate limiting |
| Database | MongoDB (Atlas or local) |
| Payments | Stripe Checkout (optional — activates automatically when `STRIPE_SECRET_KEY` is set) |

---

## Quick start

```bash
# 1. install dependencies (root + server + client)
npm install
npm install --prefix server
npm install --prefix client

# 2. create your environment file
npm run seed --prefix server -- --setup      # interactive Atlas URI prompt, writes server/.env
#   ...or copy the template manually:
#   cp server/.env.example server/.env

# 3. seed the catalogue (idempotent upserts)
npm run seed

# 4. create the admin account for /admin (creates or promotes the email)
npm run admin -- --email you@example.com --password "a-long-password" --name "Your Name"

# 5. run API + web together
npm run dev
```

* Web app → <http://localhost:5173>
* API → <http://localhost:5000/api/health>

For a production build:

```bash
npm run build     # builds the PWA into client/dist
npm start         # Express serves the API *and* the built SPA on PORT
```

---

## Environment variables (`server/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string (Atlas SRV or local) |
| `MONGO_DB` | no | Database name, defaults to `cee_hairs` |
| `JWT_SECRET` | yes | Signing secret for auth tokens (use a long random string) |
| `PORT` | no | API port, defaults to `5000` |
| `CLIENT_URL` | yes | Allowed browser origin for CORS, e.g. `http://localhost:5173` |
| `STRIPE_SECRET_KEY` | no | Enables Stripe Checkout; without it card checkout returns a clear 503 |
| `STRIPE_WEBHOOK_SECRET` | no | Verifies Stripe webhook signatures |
| `SHIPPING_RATE_ID` | no | Stripe shipping rate to attach to Checkout sessions |

`server/configure.js` is an interactive helper: it prompts for the Atlas URI, pings the cluster to
confirm it is reachable, then writes `server/.env`. It never writes your secrets into source control.

---

## Seeding

```bash
npm run seed                          # apply the full catalogue
FIRST_ADMIN_EMAIL=you@example.com npm run seed   # + promote that user to admin
npm run admin -- --email you@example.com --password "a-long-password"   # create or update an admin
```

The catalogue lives in `server/catalog.js` so it is easy to extend. Seeding uses `bulkWrite`
upserts, so it is safe to run repeatedly.

---

## API overview

Base URL `/api`. All protected routes need `Authorization: Bearer <token>`.

### Products
| Method | Route | Notes |
| --- | --- | --- |
| `GET` | `/products` | Filters: `category`, `search`, `sort`, `featured`, `bestSeller`, `newArrival`, `min`, `max`, `page`, `limit`. Returns `products`, `count`, `pages`, `priceRange` |
| `GET` | `/products/:slug` | Single product with reviews |
| `POST` | `/products` | Admin only |
| `PUT` | `/products/:id` | Admin only |
| `DELETE` | `/products/:id` | Admin only |
| `POST` | `/products/:id/reviews` | One review per user, rating 1–5 |

### Users
| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/users/register` | Name, email, password (min 8 chars) |
| `POST` | `/users/login` | Returns a JWT |
| `POST` | `/users/admin-login` | Admin portal sign-in (rate limited) |
| `GET` | `/users/profile` | Current user |
| `PUT` | `/users/profile` | Update name / email / address |
| `PUT` | `/users/password` | Change password (needs current password; signs out other sessions) |
| `POST` | `/users/logout` | Increments `tokenVersion`, invalidating issued tokens |

### Orders
| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/orders` | Cash on delivery. Server-side pricing, atomic stock decrement |
| `GET` | `/orders/mine` | Current user's orders |
| `GET` | `/orders/:id` | Owner or admin only |
| `GET` | `/orders` | Admin only — all orders |
| `GET` | `/orders/stats` | Admin only — dashboard KPIs, 7-day sales/profit, top styles, low stock |
| `PUT` | `/orders/:id/status` | Admin only |

### Site content
| Method | Route | Notes |
| --- | --- | --- |
| `GET` | `/content` | Public site text, never cached |
| `PUT` | `/content` | Admin only — updates the text shown on storefront pages |

### Payments
| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/payments/checkout` | Creates a Stripe Checkout session; returns `{ url, orderId }` |
| `POST` | `/payments/webhook` | Raw-body Stripe signature verification, reconciles `isPaid` |
| `GET` | `/payments/session/:id` | Session status |

---

## Security and integrity

* **Server-authoritative pricing.** The client never sends prices. Totals, tax (8%) and shipping
  (free over $150, otherwise $12.99) are computed on the server.
* **Atomic stock.** Inventory is decremented with `findOneAndUpdate` + `$expr`, so two shoppers
  cannot buy the same last unit.
* **MongoDB transactions** with an automatic non-transactional fallback for standalone servers
  (local `mongod` has no replica set, so checkout still works there).
* **Stock restored** automatically if an order or payment session fails after reservation.
* **JWT invalidation** via a per-user `tokenVersion` counter, so logout really logs out.
* **Helmet, CORS allow-list, rate limiting** on auth and write endpoints.
* **Variant validation** — the server rejects malformed length/density variants.
* Passwords are bcrypt-hashed; the `password` field is `select:false` by default.

---

## PWA features

* Installable to the home screen (manifest with 192/512 icons plus a maskable icon).
* `beforeinstallprompt` capture with a custom install prompt.
* Pre-cached app shell, NetworkFirst for the products API, CacheFirst for images.
* Live updates: product, content, and order data polls in the background and refreshes on focus, reconnect, and admin changes, so the storefront updates without a manual refresh.
* The service worker checks for new app versions and reloads automatically when a new version takes control.
* Phone app layout with a fixed bottom navigation bar, safe-area padding, and card layouts in the admin panel.
* Offline banner that explains the bag still works but checkout needs a connection.
* The bag is persisted in `localStorage` so it survives restarts and works offline.

---

## Testing

```bash
npm test
```

Runs the API tests against an ephemeral in-memory MongoDB (`mongodb-memory-server`): catalogue
pagination and filters, auth, token invalidation, order pricing and stock integrity, forged-price
rejection, incomplete-address rejection, ownership isolation between users, admin-only routes,
review validation, and 404 handling.

---

## Project layout

```
├── client/                 # React + Vite + Tailwind PWA
│   ├── public/             # icons and product photography
│   ├── src/
│   │   ├── components/     # Navbar, Footer, ProductCard, overlays
│   │   ├── context/        # AuthContext, CartContext
│   │   ├── pages/          # Home, Shop, ProductDetail, Checkout, Orders, Account
│   │   ├── api.js          # axios instance with auth header
│   │   └── hooks.js        # useProducts hook + fetchProducts helper
│   └── vite.config.js      # PWA plugin + dev proxy
├── server/
│   ├── config/             # database connection
│   ├── middleware/         # auth guards
│   ├── models/             # Product, User, Order
│   ├── routes/             # products, users, orders, payments
│   ├── catalog.js          # seed catalogue
│   ├── pricing.js          # totals, tax, shipping, input cleaning
│   ├── seed.js             # idempotent seeding
│   ├── configure.js        # interactive .env setup
│   └── tests/              # API test suite
└── package.json            # root scripts (dev, build, start, seed, test)
```

---

## Deployment

1. Provision a MongoDB Atlas cluster and a database user.
2. Copy the environment template and fill in `MONGO_URI`, `JWT_SECRET` and `CLIENT_URL`.
3. Run `npm install`, `npm run build`, then `npm start`.
4. Set `CLIENT_URL` to the public origin so CORS and cookie-free auth work.
5. Optional: set `STRIPE_SECRET_KEY` and register `/api/payments/webhook` as a Stripe webhook
   endpoint, then set `STRIPE_WEBHOOK_SECRET`.

### Vercel auto-deploy

Both Vercel projects (`cee-hairs` and `client-2gm9`) are connected to this GitHub repository, so
every push to `main` deploys automatically:

* `cee-hairs` builds from the repository root and serves the storefront and the `/api` backend.
* `client-2gm9` builds from `client/` and sends `/api` requests to `cee-hairs.vercel.app`.

On Render, Railway, Fly.io or similar: use `npm install && npm run build` as the build command and
`npm start` as the start command, with the root directory set to the repository root.

---

## Notes

* Photography in `client/public/images` is editorial placeholder imagery. Replace it with your own
  product photos — keep the 4:5 crop ratio so the grid stays even.
* Card payments stay disabled until a Stripe key is configured; the UI shows a clear message
  instead of failing silently.
