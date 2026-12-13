@AGENTS.md

# ICONIC CLOTHS — Project Guide

## Project identity

- **Brand:** ICONIC CLOTHS
- **Industry:** Premium streetwear and fashion e-commerce.
- **Design direction:** Cinematic, minimal, editorial, bold, modern and luxurious.
- The site must feel like an independent premium fashion label, not a generic e-commerce template.

## Architecture

Two separate git repositories that work together:

| Repo | Path | Stack |
|---|---|---|
| Storefront + admin (this repo) | `e:\iconic\iconiccloaths` | Next.js 15 (App Router), React 19, Tailwind 3, JavaScript (no TypeScript) |
| REST API | `e:\iconic\iconic_node` | Express 4, Mongoose 8, JWT, Multer, Cloudinary, Sharp (ES modules) |

### Frontend (`src/`)
- `app/` — routes: `/` (home), `shop`, `shop/[id]` (product detail), `collections`, `checkout`, `account`, `login`, `about`, `contact`, and `admin/*` (dashboard, products, categories, attributes, orders, sections).
- `app/api/*.js` — the client-side API layer. `api.js` exports `apiRequest` (base URL from `NEXT_PUBLIC_API_URL`, attaches the customer or admin JWT from `localStorage`). Domain modules: `productapi`, `orderapi`, `authapi`, `adminapi`, `uploadapi`. **Always fetch data through these modules.**
- `context/` — `AuthContext` and `CartContext` (cart, and wishlist where implemented). Use these; don't build parallel state.
- `components/` — storefront sections (`HeroSection`, `FloatingRackHero`, `ThreeGarmentShowcase`, `DynamicSections`, `BestsellersSection`, `CategoryArches`, `EditorialManifesto`, `StorySection`, `ShadowsDropSection`, …), shared UI (`ProductCard`, `Navbar`, `Footer`, `CartDrawer`, `QuickViewModal`, `SearchModal`, `StoreShell`, `SmoothScroll`, `IconicLoader`), and `admin/` (product form, image crop, filter drawer).
- `lib/ClothPhysics.js` + `three` — the interactive 3D garment. `lib/db.js`, `models/`, `middlewares/` and `middleware.js` are existing server-side code; leave them alone unless the task is about them.
- `next.config.mjs` rewrites `/api/*` to `NEXT_PUBLIC_BACKEND_URL`.

### Backend (`iconic_node`)
- `server.js` mounts `/api/auth`, `/api/admin`, `/api/products`, `/api/categories`, `/api/orders`, `/api/sections`, `/api/attributes`, `/api/upload`, `/api/seed`.
- Layers: `routes/` → `controllers/` → `models/`, with `middlewares/` (auth, errors, uploads) and `utils/` (`asyncHandler`, `cache`, `generateToken`).
- Orders check live inventory before they are placed so stock can't be oversold. Keep that check.

### Brand system already in place
- Fonts (Google Fonts, loaded in `app/layout.js`): **Syne** for display and headings, **Inter** for body and UI.
- Colors (`tailwind.config.js` → `brand.*`): black `#08080a`, dark `#111114`, card `#16161a`, border `#24242c`, accent `#ffffff`, gray `#8a8d9b`, lightGray `#b5b7c0`.
- Motion: `framer-motion`, `gsap`, `lenis` (smooth scroll, via `SmoothScroll`), `three`. Icons: `lucide-react`.

### Commands
- Frontend: `npm run dev`, `npm run build`, `npm run lint`
- Backend: `npm run dev` (nodemon), `npm start`

## Development rules

- Keep all existing backend functionality, API integrations, authentication, database schemas and business logic working.
- Never replace dynamic backend data with hardcoded mock data.
- Keep cart, wishlist, product variants, filters, sorting, checkout and existing navigation working.
- Understand existing components before creating new ones.
- Reuse existing utilities, hooks and components wherever appropriate.
- Follow the existing project architecture and technology stack.
- Do not install new dependencies unless there is a genuine need for them.
- Do not modify unrelated files.
- Never expose environment variables or sensitive information. Never read out, print or commit `.env` values.
- Do not modify database schemas or backend contracts (routes, request and response shapes) without explicit approval.
- Inspect only the relevant files instead of repeatedly scanning the whole repository.

## UI and design rules

- Use the `frontend-design` skill for significant UI development tasks.
- Keep the existing premium black and monochrome brand identity.
- Use cinematic photography, bold typography, strong composition and intentional whitespace.
- Avoid generic AI-generated layouts.
- Avoid excessive cards, borders, boxes, badges, gradients and rounded containers.
- Customer-facing pages must not look like an admin dashboard.
- Use editorial layouts, asymmetric compositions and full-bleed imagery where appropriate.
- Keep typography, spacing, colors, buttons and product cards consistent across all pages (reuse `ProductCard`).
- Use the existing brand fonts (Syne and Inter) unless there is a compelling reason to change them.
- Every section must have a clear visual purpose.
- Avoid repeating identical product grids unnecessarily.
- Prioritize product discovery and purchase conversion.
- Never invent reviews, sales numbers, discounts, fabric specifications or shipping promises. Show only what the backend provides.

## Animation rules

- Keep existing working animations and the interactive 3D models.
- Use the animation libraries already installed (framer-motion, gsap, lenis, three).
- Use subtle, purposeful transitions and cinematic scroll animations.
- Do not animate every element.
- Keep scrolling smooth and performance good.
- Respect `prefers-reduced-motion`.
- Provide lighter mobile alternatives to expensive animations, including the 3D and WebGL scenes.

## Responsive and performance rules

- Every page must work on mobile, tablet and desktop.
- Avoid horizontal overflow and layout shift.
- Optimize images, video and 3D assets.
- Lazy-load non-critical content.
- Keep SEO metadata and semantic HTML.
- Keep contrast accessible, keyboard navigation working and focus states visible.
- Handle loading, error, empty and low-product-count states gracefully.

## Workflow rules

- Before a major redesign, explain the implementation plan.
- Work on one page at a time.
- Do not redesign other pages without permission.
- After implementing, run the relevant lint and build and check that the affected functionality still works.
- Keep explanations concise and report the files changed.
