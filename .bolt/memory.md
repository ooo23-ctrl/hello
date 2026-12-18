# Project memory

## Product intent & audience

- **Brathamatu** — a property rental platform for the Kenyan market (M-Pesa payments, shilling budgets, guesthouse/caretaker roles).
- Two-sided: public marketplace for renters (browsable without an account) + authenticated portals for landlords, tenants, owners, caretakers, guesthouse front desk, and superadmin.
- Awaiting a backend brief for a FastAPI API; until then runs on the built-in provisioned database with all server calls isolated in one service file for a clean swap.

## Brand personality & voice

- Honest and transparent: pending features show clear "pending integration" messages rather than fake success; auth flows degrade gracefully (e.g. Google OAuth states it's not enabled rather than pretending).
- Production-worthy, polished, "beautiful, not cookie cutter" (per `.bolt/prompt`).

## Visual design & UX direction

- Marketplace: hero with intelligent search (location, type, budget, bedrooms), trending locations, featured/affordable/premium/short-stay sections, browse page with filters + sorting + pagination.
- Property detail: photo gallery, amenities, viewing requests, landlord messaging, save-to-favourites (signed-in only).
- Landlord command centre: live KPIs, colourful charts (collections trend, occupancy mix, property performance, expenses), properties/units, tenants, leases, invoices with printable professional preview, payment recording (M-Pesa/bank/cash), expenses, and a draggable maintenance board.
- Role-based navigation; five portals: tenant home (balance, next payment, notices), owner performance, caretaker duty board, guesthouse front desk (reservations, check-in/out), superadmin platform analytics.
- Stack: React + Vite, Tailwind, lucide-react icons, `@/` path alias (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Routing in App.tsx uses role-based redirects and guards; unauthenticated users can browse the marketplace fully.
- Email/password auth + password reset implemented; Google sign-in uses real OAuth with a clear disabled state if not configured on the provider. Keep auth secrets/keys in secure config — never hardcode tokens or codes.
- No API contracts invented: real-backend features (PDF downloads, M-Pesa checkout, WhatsApp sharing, map view) intentionally show "pending integration" instead of stubbing success.
- Typecheck and production build verified passing.

## Open questions & assumptions

- Backend brief document never arrived — share it to define API contracts and trigger the single-file swap to FastAPI.
- Assume M-Pesa and currency formatting stay Kenya-specific; confirm if multi-region needed.
- Google OAuth provider configuration status unconfirmed.