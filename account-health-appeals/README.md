# E-commerce Solutions

Three-pillar e-commerce growth platform combining:
1. **Programmatic SEO Knowledge Directory & Zero-Inventory Digital Store** — Server-rendered `/guides/:slug` pages with JSON-LD schema, dynamic `/sitemap.xml`, and Stripe-ready digital products + recurring directory membership.
2. **E-Commerce Store Design & Real-Time Operations** — Interactive Store Visibility Diagnostic and service retainers for Shopify, Squarespace, WooCommerce, and headless storefronts.
3. **Amazon Account Specialists** — Interactive case triage for Brand/Category Ungating, Section 3 Reinstatement, Account Health Violations (IP/Authenticity/ODR), and ASIN Suppression.

## Quick Start (Local)
```bash
node server.js
```
Open `http://localhost:3000`.

## Deploy to Render
1. Push this repo to GitHub (`lunabeargear-oss/ecommerce-solutions`).
2. Create a new Web Service on Render connected to the repo (or deploy via `render.yaml`).
3. Set `SITE_URL` to your Render or custom domain URL.
4. Add `STRIPE_SECRET_KEY` in Render Environment Variables to activate live Stripe Checkout for all digital kits and directory memberships.
