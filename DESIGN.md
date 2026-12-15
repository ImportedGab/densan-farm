# Densan Farm — Design System & Visual Direction (`DESIGN.md`)

**Locked Direction:** **Direction A — Heritage Pasture Editorial (Minimal)**  
**Audience & Context:** Mobile-first (`375px` baseline) live catalog & order portal shared from the Densan Farm Facebook Page and Messenger, paired with a clean phone-friendly `/admin` dashboard.

---

## 1. Visual Restraint & Aesthetic Principles
- **Editorial Calm, Zero Clutter:** Generous warm whitespace, hairline borders, and scannable hierarchy.
- **Clean Photography:** Never stack decorative clip-art, floating promo banners, or multiple corner badges over photos. Keep at most **one** status badge (top-right) on product card thumbnails, and **zero** overlaid badges on the Hero photo.
- **Concise Copy:** Every section should communicate in 1–2 short lines—avoid filler paragraphs or redundant labels.

---

## 2. Color Palette & Semantic Tokens

| Token / Role | Hex | Usage |
|---|---|---|
| **Primary Forest Green** | `#1E4620` | Brand mark, primary livestock CTAs (`Reserve`), active nav/filter highlights |
| **Surface Cream** | `#FAF7F2` | Main page background canvas |
| **Secondary Sand** | `#F2ECE1` | Alternating section bands, subtle secondary buttons & pill surfaces |
| **Card Surface** | `#FFFFFF` | Product cards, inquiry form card, pickup/delivery cards |
| **Warm Stone Border** | `#E5DDD0` | `1px` card borders and subtle section dividers (`#EAE3D7` / `#F0EAE0` inner hairlines) |
| **Terracotta Accent** | `#C86D2D` | 11px uppercase section eyebrows, Farm Meat order CTAs (`Order Cut`), italic `"Ask for Price"` emphasis |
| **Primary Ink** | `#1C211C` | Headlines, titles, prices |
| **Muted Ink** | `#565E56` | Supporting body text & descriptions |
| **Subtle Meta** | `#7A756C` | SKU metadata, unit suffixes (`/ kg`), secondary labels |

### Status Pill Tokens
- **Available / In Stock (`available`, `in_stock`):** Background `#E6F0E7`, Text `#1E4620`
- **Reserved / Limited (`reserved`, `low_stock`):** Background `#FDF0E6`, Text `#A8531B`
- **Sold / Sold Out (`sold`, `sold_out`):** Background `#ECEAE5`, Text `#6B6760`

---

## 3. Typography (Google Fonts)
- **Display / Headings / Pull Quotes:** `Newsreader` (regular `400`, medium `500`, semibold `600`, plus `italic` for editorial emphasis). Use fluid `clamp()` sizing on hero/section headings and `text-wrap: balance`.
- **Body & UI Controls:** `DM Sans` (`400`, `500`, `600`) for clean mobile legibility on buttons, forms, and descriptions.
- **Data / SKUs / Prices / Eyebrows:** `JetBrains Mono` (`400`, `500`, `600`) with `font-variant-numeric: tabular-nums` for SKUs (`DF-C01`, `DF-M01`), weights, stock counts, prices (`₱62,000`, `₱540 / kg`), and uppercase `11px` section eyebrows.

---

## 4. Cleaned-Up Component Anatomy

### Hero Section (`HeroSection.tsx`)
- **Desktop (`lg:`):** Asymmetric 12-column split (`7` cols text / `5` cols `4:3` image) on `#FAF7F2`.
- **Mobile (`375px`):** Single-column vertical stack.
- **Elements:**
  1. Mono eyebrow (`FAMILY-RUN FARM`)
  2. `Newsreader` headline with italic `#1E4620` accent phrase
  3. One-sentence value proposition
  4. Two clean CTAs: `Browse Stock` (solid `#1E4620`) and `Message Farm` (outlined `#D8CFC0` / `#1E4620`)
  5. Single clean `4:3` farm photo frame (`border-[#E2D9C8]`, rounded-lg) with **no overlaid badges**

### Product Card (`ProductCard.tsx`)
Unified layout for both **Live Animals** and **Farm Meats**, differentiated cleanly by status and CTA accent color:
1. **`16:10` Photo Area:** Clean photo with **only 1** top-right status pill (`Available`, `Reserved`, `Sold`, `In Stock`, `Limited`, `Sold Out`).
2. **Meta Line:** Combined mono line — `DF-C01 · Cattle` (or `DF-M01 · Beef`).
3. **Title:** `Newsreader` `18px–20px` product name.
4. **Concise Spec Line:** Single scannable mono summary (`14 mos · ~280 kg · Vaccinated` or `1 kg pack · Vacuum-sealed`).
5. **Footer Row (hairline top border `#F0EAE0`):**
   - **Left:** Tabular price (`₱62,000` or `₱540 / kg`) — or if `show_price === false` or `price === null`, italic Terracotta `"Ask for Price"`.
   - **Right:** Single primary action button (`Reserve` in `#1E4620`, `Inquire for Price` in `#1E4620`, `Order Cut` in `#C86D2D`, or disabled `Sold Out` in `#E5E2DC`).

---

## 5. Modular Landing Page Architecture
To allow **one-by-one visual customization** of any section without side effects, the landing page (`src/pages/HomePage.tsx`) is an explicit composition of independent section components:

- `src/components/layout/Navbar.tsx` — Sticky editorial header + mobile menu
- `src/components/layout/Footer.tsx` — Compact footer with navigation and farm info
- `src/components/home/HeroSection.tsx` — Hero banner & primary CTAs
- `src/components/home/LivestockSection.tsx` — Category/status filter + live animal cards
- `src/components/home/MeatsSection.tsx` — Cut filter + butcher cut cards
- `src/components/home/FarmStorySection.tsx` — Concise raising, health & handling standards
- `src/components/home/FulfillmentSection.tsx` — Farm Pickup (with Google Maps button) & Local Delivery cards
- `src/components/home/InquirySection.tsx` — Messenger/Call/Viber quick actions + structured Reservation/Order form
- `src/components/catalog/ProductCard.tsx` — Shared product card component
- `src/components/catalog/StatusBadge.tsx` — Shared status pill component

---

## 6. Responsive & Mobile-First Baseline
- **Baseline:** `375px` single-column mobile layout (large touch targets, clean 16px+ input fonts to prevent iOS zoom, horizontal-overflow-free cards).
- **Breakpoints:** Scale cleanly to 2-column (`md:`) and 3-column (`lg:`) product grids without changing card internal structure.
