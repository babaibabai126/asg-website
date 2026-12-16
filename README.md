# A S Geosolutions — website + admin panel

A mobile-friendly company website with an admin panel for managing products,
quote requests and contact messages. Built as a static multi-page site that
uses **Supabase** (database, auth and file storage) through the Supabase JS
client — no build step — and deploys to **Vercel** straight from GitHub.

> Survey instruments, GPS and accessories — importer & dealer in Kolkata.

---

## Pages

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `index.html` | Home — hero, brands, categories, featured products, services |
| `/about` | `about.html` | About Us — what we do, partners, brands |
| `/products` | `products.html` | Products — searchable catalogue, add to quote |
| `/services` | `services.html` | Services & Support — servicing & calibration |
| `/contact` | `contact.html` | Contact Us — phone/email/address + message form |
| `/quote` | `quote.html` | Request a Quote — submits the cart to Supabase |
| `/admin` | `admin.html` | Admin panel — login + dashboard + product CRUD + quotes + messages |

Clean URLs (`/about` etc.) are handled by `vercel.json`.

## Tech

- Plain HTML, CSS and vanilla JS — no framework, no build step.
- [Supabase JS v2](https://supabase.com/docs/reference/javascript) loaded from CDN.
- Fonts: Inter + Space Grotesk (Google Fonts).
- Brand colours: navy `#0B2536`, blue `#0077B6`, accent `#0090E0`, yellow CTA `#FFC72C`.

---

## 1) Set up Supabase

1. Create a project at <https://supabase.com> and note the **Project URL** and
   **anon public key** (*Project Settings → API*).
2. Open the **SQL Editor** and run the whole file [`supabase/schema.sql`](supabase/schema.sql).
   This creates the `categories`, `products`, `quote_requests` and
   `contact_messages` tables, enables **Row Level Security**, creates a public
   `products` storage bucket, and **seeds all 11 categories and 60 products**
   from your catalogue so the site is populated immediately.
3. Create your admin login: **Authentication → Users → Add user**, enter an
   email + password, and tick **Auto Confirm User**. That account signs in at
   `/admin`.

The anon key is safe to ship in a static site — data is protected by RLS:

- Public visitors can only **read** visible categories/products and **submit**
  quote/contact forms.
- Only the authenticated admin can read/update/delete products, quotes and
  messages, and upload product images.

## 2) Connect the site to Supabase

Open [`js/config.js`](js/config.js) and paste your values:

```js
window.ASG_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT-ref.supabase.co",
  supabaseAnonKey: "YOUR-SUPABASE-ANON-PUBLIC-KEY",
  storageBucket: "products",
  ...
};
```

Company details (phone, address, GSTIN, partners, brands) and the navigation
live in the same file.

## 3) Run locally

No build step — just serve the folder:

```bash
cd asg-website
python3 -m http.server 8080
# open http://localhost:8080
```

Open `http://localhost:8080/admin.html` and sign in with the user you created.

> Until `config.js` is filled in, the public site shows categories from the
> built-in fallback and the product list shows a friendly "publish from the
> admin panel" message; forms show a "configure Supabase" notice. Once wired
> up, everything works live.

## 4) Deploy to Vercel

1. Push this folder to a GitHub repository (see below).
2. In Vercel, **Add New → Project → Import** the GitHub repo.
3. Framework preset: **Other**. Build command: *leave empty*. Output directory:
   `.` (root). Vercel serves the static files and applies `vercel.json`.
4. Deploy. Your site is live at `https://<project>.vercel.app`.

That's it — no environment variables needed, because the Supabase keys live in
`js/config.js`. (If you prefer env vars, you can read them at runtime instead;
the current setup keeps deployment to a single click.)

---

## Using the admin panel (`/admin`)

- **Dashboard** — counts of new quotes, unread messages, products and
  categories, plus the latest quote requests.
- **Products** — search and filter, toggle **Show on website**, edit or delete.
  **Add product** opens a form with name, category, sub-category, brand,
  description, photo upload (stored in Supabase Storage) and a visibility
  toggle. Saved products appear on the public `/products` page immediately.
- **Quotes** — every request submitted from the public *Request a Quote* form.
  Filter by New / Replied / Closed, call the customer, and advance the status.
- **Messages** — submissions from the public *Contact Us* form. Mark read or
  delete.

## File structure

```
asg-website/
├── index.html  about.html  products.html  services.html  contact.html  quote.html  admin.html
├── css/styles.css
├── js/
│   ├── config.js            ← Supabase keys + company details (EDIT THIS)
│   ├── supabase-client.js   ← creates the Supabase client
│   ├── site.js              ← header/footer/menu, cart, data helpers
│   ├── home.js  about.js  services.js  products.js  forms.js
│   └── admin.js             ← admin SPA (auth, CRUD, quotes, messages)
├── assets/  logo.png  logo-white.png  favicon.svg
├── supabase/schema.sql      ← run this in the Supabase SQL editor
├── vercel.json
└── README.md
```

## Push to GitHub

```bash
cd asg-website
git init
git add .
git commit -m "A S Geosolutions website + admin panel"
git branch -M main
# create an empty repo on GitHub, then:
git remote add origin https://github.com/<you>/asg-website.git
git push -u origin main
```

---

© A S Geosolutions. Balaji Market, 1st Floor, 8, Old China Bazar Street,
Kolkata 700001 · GSTIN 19ABPFA8539E1Z0.
