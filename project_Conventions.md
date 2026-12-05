# MK Volunteers Portal — Frontend Conventions

## Stack
- Next.js App Router (`src/app/`), TypeScript, Tailwind CSS v4
- Icons: lucide-react only (no emoji, ever)
- Fonts: Figtree (`--font-sans` in globals.css)

## Colors — green and white (src/app/globals.css @theme)
- Surfaces: white (`bg-white`) in light mode; `dark:bg-[#0d1117]` (page) and `dark:bg-[#161b22]` (cards) in dark mode
- `primary-*` (green, #006634 = primary-700) is the only accent: buttons, links, active nav, highlights, progress bars, badges
- `primary-350` is the green for accents in dark mode (`dark:text-primary-350`, `dark:bg-primary-350`)
- `gray-*` is for body text and borders only
- The blue `secondary-*` and cream `accent-*` tokens are retired and no longer defined — do not use them
- Status colors are allowed only for meaning: `red-*` for errors/destructive actions, `amber-*` for "pending"
- Never use raw hex colors in components, except the two dark-mode surface colors above
- Use the shared components in `src/components/ui` (Button, Card, Badge, Input, Select, Textarea, Modal, Tabs, Spinner, EmptyState, ErrorState, Toast, ProgressBar) instead of re-styling elements; see `/design-system`

## Dark Mode
- Manual toggle via Context in `src/app/provider.tsx` (useTheme hook)
- Class-based: `.dark` on <html>, NOT prefers-color-scheme
- Every bg-white needs dark:bg-[#161b22] (cards) or dark:bg-[#0d1117] (page bg)
- Every border-gray-200 needs dark:border-white/[0.08]
- Every text-gray-800 needs dark:text-gray-100; text-gray-500 needs dark:text-gray-400
- Buttons: bg-primary-700 dark:bg-primary-350, with dark:text-gray-900 (dark text on bright dark-mode green)

## Animations (defined in globals.css)
- animate-fade-in — page content, overlays
- animate-scale-in origin-top-right — dropdowns/popups
- animate-slide-in-left — drawers/sidebars
- Buttons get automatic press feedback (global CSS rule) — no need to add manually

## Accessibility
- Every icon-only button MUST have aria-label
- Dropdowns/toggles get aria-expanded
- List-item action buttons (e.g. "Download X") get descriptive aria-label including the item name

## Data pattern (real API)
- All HTTP calls go through `src/lib/api.ts` (base URL from `NEXT_PUBLIC_API_URL`, bearer token in memory, httpOnly refresh cookie, automatic refresh on 401)
- Typed endpoint wrappers live in `src/lib/api/endpoints.ts`; response types in `src/lib/api/types.ts`
- Every call resolves to `{ success: true, data } | { success: false, error }` and never throws
- Load page data with the `useApi` hook (`src/lib/useApi.ts`) and always render loading, empty and error states
- Protect pages with `<RequireAuth roles={[...]}>` from `src/lib/auth.tsx`

## File structure
- Each dashboard feature = folder under src/app/dashboard/ with its own page.tsx
- Shared layouts (like AuthLayout) go in src/app/components/
- Reusable typed UI primitives go in src/components/ui/ (exported from src/components/ui/index.ts)
- Dynamic routes use [paramName] folder naming

## Component style
- "use client" only when needed (state, hooks, browser APIs)
- Rounded corners: rounded-lg (buttons/inputs), rounded-xl (cards)
- Card pattern: bg-white dark:bg-[#161b22] rounded-xl border border-gray-200 dark:border-white/[0.08] p-5