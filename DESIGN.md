# DreamForge ERP Design System

## 1. Design direction

The workspace draws on layered organic suede and sculptural topographic forms: **deep pine-moss forest green**, **warm cream parchment suede**, and **burnt saddle terracotta / cognac copper**. Instead of rigid square boxes or cold petrol-blue chrome, modules use generous **squircle geometry** (`corner-shape: squircle` with high-radius fallback), pill-shaped controls, and **multi-layered atmospheric scrims** that soften depth while preserving crisp operational contrast.

The interface prioritizes production decisions, active work, deadlines and financial records. The same vocabulary applies to Dashboard, Software enquiries, Queue, New order, Slicer (including individual models), Printer, Pricing, Website catalogue, Instagram, Ask Batsy, Settings and the connection/error states.

- Use the official DreamForge mark in `public/logo/company-logo.jpeg`. Preserve the symbol's proportions and high contrast.
- Keep controls, forms and operational records readable against solid forest surfaces or warm cream suede ledgers.
- Create depth with translucent botanical scrims, gentle inner specular highlights, squircle silhouettes, and occasional asymmetry.
- Limit the cream suede surface (`.df-paper`) to financial analysis, ledger data and high-value summaries. Use forest moss for operational work and burnt saddle terracotta for module headings.
- Keep the main canvas wide and use the existing navigation dock/sidebar behavior.
- Avoid cold blue tones, sharp boxy `2px` corners, neon, background grids, decorative corner brackets, and ornamental HUD symbols.

## 2. Color and material

Use semantic tokens from `src/styles.css` so every page inherits the palette. Use explicit colors only for intentional chart series, brand artwork or genuine product/filament swatches.

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--background` | #0d1710 |
| Sidebar | `--sidebar` | #101d14 |
| Operational panel | `--card` | #16271b |
| Raised controls | `--raised` | #223929 |
| Recessed surface | `--muted` | #1b2f21 |
| Hover surface | `--accent` | #2c4935 |
| Cream suede | `--df-cream` | #e2d3b3 |
| Light cream suede | `--df-cream-light` | #f2e7d0 |
| Shaded cream suede | `--df-cream-shade` | #cfc09e |
| Saddle terracotta | `--df-walnut` | #985028 |
| Deep saddle terracotta | `--df-walnut-deep` | #6b3518 |
| Cognac copper highlight | `--df-cognac` | #c6763f |
| Primary text, dark | `--foreground` | #f2e7d0 |
| Secondary text, dark | `--muted-foreground` | #c5d1c2 |
| Borders | `--border` | #37533f |
| Interactive boundaries | `--line`, `--input` | #506f58 |
| Primary control | `--primary` | #e2d3b3 |
| Primary control ink | `--primary-foreground` | #122016 |
| Active telemetry | `--holo` | #98c7a3 |
| Success | `--success` | #86c596 |
| Warning | `--warning` | #e2a45c |
| Destructive | `--destructive` | #c25542 |

### Light data surfaces

Apply `.df-paper` to a self-contained financial summary or ledger. It establishes local foreground, control, border and focus tokens. Use `#142318` as primary ink, `#3c5241` as secondary ink, `#1d462a` as primary action, `#b6a481` as dividing line and `#1d5a34` for positive financial values. Use `#a13726` for negative values. Chart revenue is deep forest `#234d30` and cost is burnt terracotta `#a9582a`.

Treat text contrast as a functional requirement. Target WCAG AA contrast (4.5:1 for normal text, 3:1 for large text and meaningful graphical controls). On a light panel, check all interactive children with the local light-surface tokens. Use labels and icons along with color for status.

## 3. Texture, squircles, concentric corners, and scrims

- **Procedural Suede & Leather Grain:** Surfaces are never flat solid CSS fills. `src/styles.css` defines three zero-DOM inline SVG `feTurbulence` grain layers (`--df-grain-forest`, `--df-grain-suede`, `--df-grain-leather`) composed into reusable material surface presets (`--df-surface-forest`, `--df-surface-suede`, `--df-surface-leather`) with directional patina gradients and top-edge specular catch-lights (`inset 0 1px 0`).
- **Squircles & Concentric Corner Discipline:**
  - Top-level modules (`.df-module`, `.pd-card`, standalone `.df-paper`, dialogs, order cards) use `corner-shape: squircle` with generous radii (`1.35rem–1.5rem`).
  - Full-bleed bands inside a clipped parent (`overflow: hidden`) always use `border-radius: 0` so the parent's squircle mask clips outer corners uniformly with zero 90° vs rounded corner clashes.
  - Inset folios nested inside a padded container (such as the cream-suede `.df-workload` card inside the forest operations module) use concentric inner radii (`r_inner ≈ r_outer - margin`) with a soft contact shadow.
- **Material Hierarchy:** Saddle terracotta leather is reserved for **primary module headers** (`.df-module-heading`, `.pd-ledger-header`, `.pd-brand`), while internal sub-sections (`Needs attention`, `Printer`, `Queued jobs`, `Recent activity`) use calm recessed forest typography and subtle hairlines so the three materials breathe rather than stripe.
- **Pills:** Primary/secondary action buttons, search fields, period switchers, status chips, filter toggles, and progress bars use full pill geometry (`9999px`) for tactile warmth.
- **Scrims:**
  - `.pd-workspace-backdrop` shifts the background photograph into warm forest tones and layers canvas grain plus radial moss/cognac vignette scrims over it.
  - `.pd-topbar` and `.pd-sidebar` use frosted forest-glass scrims (`backdrop-filter: blur(18–20px) saturate(135%)`).
  - `.pd-revenue-hero` blends deep forest suede grain with a warm cognac directional glow.
  - Modal dialogs, command palette, record sheets, and printer stop-confirmation overlays use velvety botanical scrims (`rgba(7, 16, 9, 0.74)` + `backdrop-blur-md`).

## 4. Typography

| Role | Typeface | Treatment |
| --- | --- | --- |
| Brand and page title | Space Grotesk | 650 weight, compact tracking |
| Module titles | Space Grotesk | 16–20px, 600–650 weight |
| Interface | Geist | 14px base, 400–600 weight |
| Supporting labels | Geist | 12–13px, sentence case |
| Monetary figures, quantities, time and temperatures | Geist Mono | Tabular numerals, medium or semibold |
| Main financial / production figure | Geist Mono | 34–53px responsive on the dashboard |

Use the font loaders in `src/app/layout.tsx`. Use `font-display`, `font-sans`, and `font-mono` consistently. Titles establish hierarchy with size and weight. Use sentence case for standard headings and controls. Reserve short uppercase labels for compact navigation groups or deliberately small brand labels. Avoid tiny tracked prose. Numeric alignment and consistent units allow operators to compare values at a glance.

## 5. Workspace and navigation

The workspace uses the viewport's width and respects safe areas. Desktop gutters use `clamp(1rem, 1.45vw, 1.75rem)`, and the panel gap is approximately `0.95rem`. Keep responsive grids shrinkable with `minmax(0, 1fr)`. Tables can scroll inside their region when narrow.

The shared `AppShell` and `WorkspaceSidebar` provide the collapsible desktop module navigation, recognisable icons, current-route state, search, notifications and context actions. Unpinned navigation can slide into view; pinned navigation reserves its width. The active route has a cream suede fill and deep forest ink. Hover uses a raised moss surface and a small icon displacement. The mobile/PWA dock is scrollable, keeps its central Find action available and respects bottom safe-area insets.

Use `PageHeader` for a page title, concise operational subtitle and relevant actions. The dashboard retains its own overview heading and period selector. On smaller viewports, wrap actions and stack layouts while preserving the DOM order and keyboard access.

## 6. Background and motion

`GlobalBackground` supplies the landscape photograph throughout the ERP using `public/dashboard/material-study.webp`, color-shifted into warm forest tones and veiled by multi-layered botanical & cognac scrims. It retains its panoramic 1983:793 aspect ratio and moves with an eight-second alternating pan and modest 1.038 scale. Non-dashboard pages use stronger scrim shading behind dense work areas.

Motion should explain navigation, hover, selection, progress or transitions. Use 120–240ms easing for controls and sidebar transitions, and longer transitions only for genuinely changing data. Honor `prefers-reduced-motion`. Avoid perpetual motion on data cards or status badges.

## 7. Components

| Component | Structure | Interaction |
| --- | --- | --- |
| Module | `.df-module` or `.pd-card`, squircle radius `1.35–1.55rem`, subtle border & soft depth | Related sections connected by hairlines |
| Module heading | `.df-module-heading`, `.pd-module-heading` or `.pd-section-header` | Saddle-terracotta gradient scrim, cream text, subtle top sheen |
| Padded panel heading | `.pd-panel-inset-heading` with `.pd-module-heading` | Extends to panel edges, body remains padded |
| Data panel | `.df-paper` | Warm cream suede surface, forest ink, scope-local focus and hover |
| Primary action | `.pd-btn.pd-btn-primary` or shared Button | Cream suede fill, forest ink, warm cognac hover; press moves by 1px |
| Secondary action | `.pd-btn-outline` or `.pd-btn-ghost` | Raised forest pill/squircle, visible moss border, lighter hover |
| Inputs | `.pd-input` and shared form controls | 40px standard height, squircle radius, clear label, visible focus ring |
| Status | `Pill` and status tokens | Full pill badge with labelled dot, subdued semantic fill and border |
| Empty state | `Empty` / `.pd-empty` | Squircle container, human-readable title, guidance and icon |
| Ledger | `.pd-ledger` and `.pd-table-scroll` | Aligned amounts, warm sand dividers, internal scrolling and hover contrast |
| Dialog | Shared Dialog, command palette or record inspection | Velvety botanical backdrop scrim, squircle popover, focus management |

## 8. Implementation and review

The authoritative style source is `src/styles.css`. Shared structure lives in `src/components/layout`, `src/components/shop/ui.tsx`, and `src/components/ui`. Use semantic Tailwind classes mapped to the CSS tokens. The dashboard components remain the layout reference. The PWA manifest (`public/manifest.webmanifest`) and `src/app/layout.tsx` viewport theme color use `#0d1710`.

Changes to the visual system must preserve existing data, calculations, access permissions, routes, and workstation integration.
