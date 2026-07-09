# Design System — Yaroslav Bulavin

## Product Context
- **What this is:** Portfolio and fine art print shop for landscape photographer and cinematographer Yaroslav Bulavin
- **Who it's for:** Art buyers, photography enthusiasts, collectors of fine art prints; visitors arriving from Instagram/UTM
- **Space/industry:** Fine art photography / editorial portfolio with integrated commerce
- **Project type:** Editorial portfolio + print shop (3 pages: Main, Catalog, Product Card)

## Memorable One Thing
> "Simple minimalist design with interesting typographic details that immediately draws attention to the visual content — you want to buy right away."

Every design decision serves this: typography earns attention, whitespace gives photos room to breathe, the buying path is seamless and never breaks the editorial mood.

## Aesthetic Direction
- **Direction:** Editorial / Fine Art — the site reads like a high-end photography monograph, not a SaaS product
- **Decoration level:** Minimal — typography and hairlines do all the work; no gradients, no blobs, no texture
- **Mood:** Still, cold, vast. The site should feel like standing at the edge of a frozen lake. The photos ARE the design.
- **Key differentiator:** Unlike most landscape photographer sites that separate portfolio from shop, here buying *continues* the story — it never breaks the editorial mood

## Typography

- **Display / Collection titles:** Playfair Display 400 — warm, editorial, literary. Brings gallery/magazine credibility. Used for collection names, product titles, photographer name.
- **Display italic:** Playfair Display 400 italic — for collection subtitles ("or how to feel gray"), adds narrative voice
- **Navigation / UI / Body:** Gilroy 400/500 — clean geometric with warmth, distinctive. Used for all navigation, labels, body copy, prices. NOT Inter/Roboto.
- **Loading:** Playfair Display via Google Fonts (`display=swap`). Gilroy via Bunny Fonts CDN (`fonts.bunny.net`).

### Type Scale
| Role | Font | Size | Weight | Tracking |
|------|------|------|--------|----------|
| Display | Playfair Display | clamp(2.8rem, 5vw, 4.8rem) | 400 | -0.02em |
| Collection heading | Playfair Display | clamp(1.8rem, 3vw, 2.6rem) | 400 | -0.01em |
| Subtitle italic | Playfair Display italic | 0.85rem | 400 | 0 |
| Navigation | Gilroy | 0.75rem | 500 | 0.14em uppercase |
| Label / tag | Gilroy | 0.68rem | 500 | 0.22em uppercase |
| Body | Gilroy | 0.88rem | 400 | 0 |
| Price | Playfair Display | 1.1–1.5rem | 400 | 0 |
| Micro label | Gilroy | 0.62–0.65rem | 500 | 0.12em uppercase |

## Color

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg` | `#F2F2F2` | Page background — warm off-white, reads as archival paper |
| `--surface` | `#EBEBEB` | Card hover states, subtle surfaces |
| `--ink` | `#151515` | Primary text, active states, borders, buttons |
| `--muted` | `#404040` | Body text, secondary labels |
| `--inactive` | `#888888` | Inactive nav items, tags, micro labels |
| `--hairline` | `#DEDEDE` | Dividers, card borders, section separators |
| `--light` | `#F2F2F2` | Text on dark/photo backgrounds (NOT pure #fff) |
| `--dark-bg` | `#1a1a1a` | Dark band backgrounds where photos appear |

**Rule:** No pure white (#fff) anywhere. Background and light text both use #F2F2F2 for consistency. No accent color — the photographs ARE the color.

## Spacing

- **Base unit:** 4px
- **Density:** Comfortable — generous whitespace that lets photos breathe
- **Scale:** 2xs(2px) xs(4px) sm(8px) md(16px) lg(24px) xl(32px) 2xl(48px) 3xl(64px) 4xl(96px)
- **Section padding:** `clamp(2rem, 6vw, 6rem)` horizontal; `5rem` vertical
- **Header height:** 64px fixed

## Layout

- **Approach:** Grid-disciplined — predictable alignment gives photos maximum clarity
- **Header:** 3-column fixed grid: `1fr auto 1fr` — left nav | centered brand | right nav + cart
- **Photo grid (4-up):** `repeat(4, 1fr)` with 4px gaps — tight grid, photos touch almost
- **Photo grid (Russian North):** `2fr 1fr 1fr` — featured photo left, two portrait right
- **Catalog grid:** `repeat(4, 1fr)` with 1.5rem gaps — more breathing room between cards
- **Product card:** `1fr 1fr` split — photo left, info right; 5rem gap
- **Max content width:** 1400px
- **Border radius:** 0 everywhere — no rounded corners; sharp edges reinforce the cold/precise aesthetic

## Motion

- **Approach:** Minimal-functional — only transitions that serve comprehension
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` — luxurious ease-out on everything
- **Photo hover:** `scale(1.04)` on image, 600–700ms — subtle zoom, no overlay flash
- **Page load stagger:** `fadeUp` — `opacity 0→1` + `translateY 14px→0`, 900ms, staggered 100ms per card
- **Button hover:** `all 300ms ease` — border/background shift, never abrupt
- **Filter tab:** background slides, no jump
- **Duration tokens:** micro(100ms) short(250ms) medium(400ms) long(700ms) reveal(900ms)

## Component Rules

### Header
- Fixed, always visible
- Transparent border-bottom becomes `1px solid var(--hairline)` — always present for separation
- Brand name centered in Playfair Display — anchors the layout optically

### Collection Row
- Label (Gilroy uppercase) above title (Playfair Display) — hierarchy is clear
- "use all collection" button — `btn-ghost` style, sits at top-right of header row AND below grid
- Hairline divider between collections

### Catalog Cards
- No card shadow — flat, clean
- Title in Playfair Display, price in Gilroy — clear hierarchy
- Category label below in micro Gilroy uppercase

### Product Card
- Hairline dividers between sections (Licensing, Description)
- Size options: sharp bordered tiles, no rounded corners
- "add to cart" — full-width `btn-primary`
- Divider-short (2.5rem black line) used as decorative separator between name and content

### Filter Tabs
- Grouped in a single bordered row
- Active state: filled `--ink` background with `--light` text
- No rounded corners

## Anti-patterns (never use)
- No pure `#ffffff` — use `#F2F2F2`
- No gradients as UI elements (only in placeholder/photo areas)
- No drop shadows on cards
- No rounded corners (`border-radius: 0` everywhere)
- No Inter, Roboto, or system-ui as primary fonts
- No purple/violet accent colors
- No 3-column feature icon grids
- No centered-everything layouts (only dark band hero is centered)
- No decorative blobs or organic shapes

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-06-08 | Playfair Display + Gilroy | Playfair = editorial/gallery authority; Gilroy = clean geometric warmth distinct from Inter |
| 2026-06-08 | Background #F2F2F2 not #fff | Warm off-white reads as archival paper, signals fine art not stock photography |
| 2026-06-08 | Light text #F2F2F2 not #fff | Consistency — same warm tone on dark backgrounds, avoids harsh white |
| 2026-06-08 | Border-radius 0 | Sharp edges reinforce the cold/precise landscape aesthetic |
| 2026-06-08 | No accent color | Photos ARE the color; adding an accent competes with the imagery |
| 2026-06-08 | Buying integrated into editorial flow | Differentiates from all competitors who separate portfolio/shop |
| 2026-06-08 | 4px photo grid gap | Photos almost touch — editorial/magazine feel, not e-commerce tiles |
