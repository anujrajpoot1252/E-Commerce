# ShopEase

A full-stack e-commerce web application with PHP session services, a Node.js REST API, and MongoDB persistence.

---

## Architecture

```text
[ User Browser ]
       |  (HTTP Requests)
       v
[ Frontend: HTML5, CSS3, JavaScript ]
       |
       +---> [ PHP Services: Sessions, Server-rendered pages, Form processing ]
       |            | (API calls via cURL)
       |            v
       +---> [ Node.js & Express: REST API & Business Logic ]
                    | (Mongoose ODM)
                    v
             [ MongoDB Database ]
```

---

## Project Structure

```text
E-Commerce/
├── .github/workflows/ (pages.yml)
├── backend/
│   ├── config/ (db.js)
│   ├── controllers/ (auth, product, cart, order, admin)
│   ├── middleware/ (auth, authMiddleware, adminMiddleware, errorHandler)
│   ├── models/ (User, Product, Cart, Order, Category, Payment)
│   ├── routes/ (authRoutes, productRoutes, cartRoutes, orderRoutes, adminRoutes)
│   ├── package.json
│   └── server.js
├── database/
│   ├── mongo_schema.js
│   ├── schema.sql
│   └── seed.js
├── frontend/
│   ├── css/ (style.css, admin.css)
│   ├── images/
│   ├── js/ (api.js, main.js, cart.js, admin.js)
│   ├── admin.html
│   ├── cart.html
│   ├── checkout.html
│   ├── create-account.html
│   ├── index.html
│   ├── login.html
│   ├── orders.html
│   └── products.html
├── php/
│   ├── config/ (config.php)
│   ├── handlers/ (login_process.php, create_process.php)
│   ├── includes/ (api_helper.php, session.php)
│   ├── account.php
│   ├── create-account.php
│   ├── index.php
│   ├── login.php
│   ├── logout.php
│   └── session_status.php
└── README.md
```

---

## Progress

### Phase 1: Environment and Core Wiring
- Added `bcryptjs` dependency for credential hashing.
- Configured environment variables template (`.env`).
- Added database connection fallback handling in `db.js`.
- Wired REST endpoints into Express `server.js`:
  - Authentication: `/api/auth`
  - Products: `/api/products`
  - Cart: `/api/cart`
  - Orders: `/api/orders`
- Configured CORS and centralized error handling middleware.
- Resolved model naming consistency (`User.js`).

### Phase 2: PHP Services and Session Layer (Completed)
- Built `php/includes/api_helper.php` for cURL REST API communication with the Node.js backend.
- Implemented `php/includes/session.php` with authentication state helpers (`is_logged_in`, `require_login`, `require_admin`).
- Created authentication form handlers: `login_process.php` and `create_process.php`.
- Created server-rendered user interface pages:
  - `php/index.php`: Services portal and session status monitor.
  - `php/login.php`: Clean sign-in form with flash messages.
  - `php/create-account.php`: Account creation form.
  - `php/account.php`: Protected user profile and token session inspector.
  - `php/logout.php`: Safe session termination.

### Phase 3: Database Seeding and Frontend Storefront (Completed)
- Created `database/seed.js` to populate 4 categories, 12 products, and default admin/customer accounts.
- Enhanced backend `productController.js` (category & sort filtering) and `cartController.js` (`PUT /api/cart/update`).
- Built multi-page storefront in `frontend/`:
  - `frontend/js/api.js`, `frontend/js/main.js`, `frontend/js/cart.js`: REST API client with local preview fallback and shared UI components.
  - `frontend/index.html`, `frontend/products.html`, `frontend/cart.html`, `frontend/checkout.html`, `frontend/orders.html`: Full browse, search, filter, cart, checkout, and order history flow.
  - `frontend/login.html`, `frontend/create-account.html`: Client-side authentication pages with PHP session bridge (`php/session_status.php`).

### Phase 4: Admin Dashboard and Live Deployment (Completed)
- Added admin backend authorization (`adminMiddleware.js`), `/api/admin` stats & order management endpoints (`adminController.js`, `adminRoutes.js`), and product update validation (`PUT /api/products/:id`).
- Built and unslopped Admin Dashboard (`frontend/admin.html`, `frontend/css/admin.css`, `frontend/js/admin.js`) with overview metrics, low-stock alerts, product add/edit/delete modal, order status updates, and order details modal.
- Updated `frontend/js/api.js` and `frontend/js/main.js` for mobile LAN/public HTTPS preview compatibility and static host sign-out support.
- Configured `.github/workflows/pages.yml` for automated GitHub Pages deployment of `frontend/`.

### Live Preview
- **Storefront:** https://theakcollections.com/ (GitHub Pages: https://anujrajpoot1252.github.io/E-Commerce/)
- **Admin Dashboard:** https://theakcollections.com/admin.html
- **Owner Panel:** https://theakcollections.com/owner.html

### Phase 5: Local Environment, Database Seeding & API Verification (Completed)
- Installed Node.js LTS, Git, and MongoDB Community Server locally.
- Configured `backend/.env` and installed backend dependencies (`backend/package-lock.json`).
- Seeded MongoDB (`node database/seed.js`): 4 categories, 12 products, and default admin/customer accounts.
- Verified live REST endpoints end-to-end on port `5000` (`/`, `/api/products`, `/api/auth/login`, `/api/auth/me`, `/api/admin/stats`).

### Next Milestone (Team Roadmap & Pending Tasks)
- [x] **Product Image Upload (`Multer` + Local Storage):**
  - **Backend:** Installed `multer`, added `multipart/form-data` image upload support in product add/edit endpoints, and configured static `/uploads` serving.
  - **Frontend:** Added `<input type="file">` and live image preview in the product modal (`frontend/admin.html`, `frontend/js/admin.js`).
- [x] **Payment Gateway Integration (Razorpay + Sandbox Mode):**
  - **Backend:** Implemented `/api/payments/create-order` and `/api/payments/verify` using `backend/models/Payment.js`, with Razorpay HMAC-SHA256 verification and automatic Sandbox mode fallback when keys are unset.
  - **Frontend:** Added Razorpay checkout + Sandbox UPI/Card payment modal in `frontend/checkout.html` and `frontend/js/api.js` (keeping `COD` direct).
- [x] **Automated API Tests (`Jest` + `Supertest`):**
  - Installed `jest` and `supertest` in `backend/` and added `npm test` (`backend/tests/api.test.js`) covering Auth, Products, Cart, Sandbox Payments, Orders, Admin, and Owner endpoints.
- [x] **Browser End-to-End Verification:**
  - Verified full flow on local PHP + Node.js servers (`localhost:8000` / `localhost:5000`): Storefront (`index.html`, `products.html`), Customer Login, Cart, UPI Sandbox Checkout (`Order Confirmed`), Order History & Cancel (`orders.html`), Admin Dashboard (`admin.html`), Owner Panel (`owner.html`), and PHP Services Portal (`php/index.php`).
- [x] **Cloud Deployment (Live Production):**
  - Deployed `backend/` Blueprint to Render (`https://shopease-backend-d36b.onrender.com`) connected to **MongoDB Atlas** (`0.0.0.0/0` Network Access configured), seeded Atlas (`node database/seed.js`), and wired `PUBLIC_API_ORIGIN` in `frontend/js/api.js` for live GitHub Pages integration.

---

## Custom Domain Setup Guide (For Teammate)

Backend (`https://shopease-backend-d36b.onrender.com`) already allows cross-origin requests (`cors()`) and connects to MongoDB Atlas, so connecting a custom domain only requires configuring **GitHub Pages + DNS + SEO**:

1. **GitHub Pages Setup:**
   - If deploying from your own GitHub repository, fork/push `main`, enable **Settings → Pages → Source: GitHub Actions**, and enter your domain (e.g., `akcollection.in`) under **Custom domain**.
   - Add `frontend/CNAME` containing only your domain name (e.g., `akcollection.in`) so `.github/workflows/pages.yml` preserves it on every deploy.
2. **GoDaddy / Registrar DNS Records:**
   - Add **4 `A` records** for `@` pointing to GitHub Pages IPs:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - Add **1 `CNAME` record** for `www` pointing to `<your-github-username>.github.io`.
   - Wait for DNS propagation, then enable **Enforce HTTPS** in GitHub Pages Settings.
3. **Update SEO & Google Search Console:**
   - Update canonical/OG URLs in `frontend/index.html`, `frontend/products.html`, `frontend/robots.txt`, and `frontend/sitemap.xml` to your custom domain.
   - Verify the custom domain in **Google Search Console** (`HTML tag` or DNS `TXT`) and submit `sitemap.xml`.

---

## Local Development

- **Frontend Demo Server:** Run `php -S localhost:8000` to view the interactive test interface.
- **Backend API:** Run `node backend/server.js` (starts on port 5000 once Node.js is installed).
