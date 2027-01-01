# AI-Powered Food Ordering & Restaurant Management System

A responsive university MVP web application for browsing a restaurant menu, placing orders, managing orders and dishes from a protected admin dashboard, and chatting with a context-aware AI Food Assistant that supports both **English** and **Roman Urdu**.

---

## Features

- **Home & Navigation**: Responsive navbar with live cart badge, mobile drawer menu, hero counter, popular categories, featured dishes, and special offers.
- **Menu & Product Details**: Live menu loaded from Supabase (`products` + `categories`) with graceful local fallback, real-time search, category filtering, price sorting, availability badges, quantity selector, and subtotal preview.
- **Authentication (Supabase Auth)**: Sign up, log in, and log out with session persistence, automatic `profiles` creation via database trigger, and role-based access (`customer` vs. `admin`).
- **Shopping Cart**: Persistent `localStorage` cart with add/remove, quantity controls, derived subtotal, flat delivery fee (`Rs. 250`, free on orders `Rs. 2,500+`), and checkout login prompt.
- **Checkout & Orders**: Delivery form with pre-filled profile details, Cash on Delivery payment option, order creation in Supabase (`orders` + `order_items`) with safe UUID resolution, confirmation screen, and order history tracking (`/orders`).
- **Admin Dashboard (`/admin`)**: Role-protected dashboard featuring:
  - **Overview**: Total orders, pending orders, revenue (excluding cancelled orders), total products, and recent orders table.
  - **Orders Management**: View all orders, filter by status, and update order status live (`pending`, `confirmed`, `preparing`, `ready`, `delivered`, `cancelled`).
  - **Menu Management (CRUD)**: Add new dishes, edit existing items, toggle availability (`Available` / `Sold Out`), and delete with inline confirmation.
- **Context-Aware AI Food Assistant**: Floating bottom-right chat widget powered by OpenRouter API:
  - Aware of the live menu (names, categories, prices, availability), current cart, delivery fee rules, and order status flow.
  - Supports **English** and **Roman Urdu** (always replies in the user's language).
  - Strictly scoped to AI Food menu, dishes, prices, cart, delivery, and order tracking.
  - Includes quick-suggestion chips, 15-second timeout (`AbortController`), and automatic fallback across fast free models.

---

## Tech Stack

- **Frontend**: React 19, Vite, JavaScript (JSX), Tailwind CSS v4, React Router v7, Lucide React
- **Backend / Database / Auth**: Supabase (PostgreSQL, Auth, Row Level Security)
- **AI Assistant**: OpenRouter Chat Completions API
- **Linting**: Oxlint

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase Database

1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor → New query** in your Supabase Dashboard.
3. Copy and run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql). This creates:
   - Tables: `profiles`, `categories`, `products`, `orders`, `order_items`
   - Automatic `handle_new_user()` profile trigger (`role = 'customer'`)
   - Secure Row Level Security (RLS) policies for customers and admins
   - Sample seed data for categories and menu items

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

*(On Windows PowerShell: `Copy-Item .env.example .env`)*

Fill in your values (never commit `.env`):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key

VITE_OPENROUTER_API_KEY=your-openrouter-api-key
VITE_OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free
```

- Find Supabase credentials under **Project Settings → API** (use only the **anon/public** key — never `service_role`).
- Get an OpenRouter API key at [https://openrouter.ai/keys](https://openrouter.ai/keys).

### 4. Run the Development Server

```bash
npm run dev
```

### 5. Promote Your First Admin Account

After signing up through `/signup`, run this in the Supabase **SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where email = 'your-email@example.com';
```

Refresh the app (or log out and back in) to see the **Admin** link in the navbar.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint checks across the codebase |

---

## Project Structure

```text
src/
├── components/
│   ├── admin/
│   │   ├── AdminMenu.jsx      # Menu CRUD & availability toggle
│   │   └── AdminOrders.jsx    # Order list, status filter & updater
│   ├── ChatWidget.jsx         # Floating context-aware AI assistant
│   ├── FoodCard.jsx           # Menu item card with Add to Cart
│   ├── Footer.jsx             # App footer
│   └── Navbar.jsx             # Responsive navigation & auth controls
├── context/
│   ├── AuthProvider.jsx       # Supabase Auth & profile state
│   ├── CartProvider.jsx       # Persistent localStorage cart state
│   ├── authContext.js
│   └── cartContext.js
├── data/
│   └── menuItems.js           # Fallback menu items & formatPrice helper
├── hooks/
│   ├── useAuth.js
│   ├── useCart.js
│   └── useMenuItems.js
├── lib/
│   └── supabase.js            # Supabase client setup
├── pages/
│   ├── Admin.jsx              # Role-protected admin dashboard
│   ├── Cart.jsx               # Shopping cart & summary
│   ├── Checkout.jsx           # Delivery form & order placement
│   ├── Home.jsx               # Hero, categories, featured & offers
│   ├── Login.jsx              # Supabase login form
│   ├── Menu.jsx               # Search, filter & sort menu
│   ├── Orders.jsx             # Customer order history
│   ├── ProductDetails.jsx     # Product page & quantity selector
│   └── Signup.jsx             # Supabase signup form
├── services/
│   ├── aiService.js           # OpenRouter prompt builder & fallback caller
│   └── menuService.js         # Supabase menu fetch & UUID lookup
├── App.jsx                    # Routes & providers
└── main.jsx                   # App entry point
supabase/
└── schema.sql                 # Database schema, triggers, RLS & seed data
vercel.json                    # SPA rewrite rules for Vercel
```

---

## Deployment (Vercel)

1. Push this repository to GitHub (confirm `.env` and `dist/` are **not** committed).
2. Import the repository in [Vercel](https://vercel.com).
3. Vercel automatically detects **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Add the following **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_OPENROUTER_API_KEY`
   - `VITE_OPENROUTER_MODEL` *(optional, defaults to fast free models)*
5. Click **Deploy**.
6. In Supabase under **Authentication → URL Configuration**, add your deployed Vercel URL to **Site URL** and **Redirect URLs** so auth redirects work in production.

### SPA Routing Note

This project includes [`vercel.json`](./vercel.json), which rewrites all routes to `/index.html`. That prevents `404` errors when directly visiting or refreshing client-side routes such as `/menu`, `/orders`, `/checkout`, `/product/:id`, or `/admin`.

> **Security note for production:** Environment variables prefixed with `VITE_` are exposed to client-side browser bundles. For a public production launch beyond a university MVP demo, move OpenRouter API calls behind a serverless function or Supabase Edge Function so the LLM API key stays strictly server-side.
