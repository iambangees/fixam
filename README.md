# FixAm — find the guide, fix it yourself

Snap/upload a photo of the broken thing, say what's wrong, and FixAm pulls
**real** repair guides made by real people: live iFixit guides, ranked
YouTube teardown/fix searches, manuals, forums and spare-parts searches.
It never invents instructions — guides are linked, searches are labelled.

Born 2026-12-21 from a Temu hand torch that started shaking/flickering,
with two screws removed and a shell that still wouldn't open.

## Features
- Photo capture/upload with rotate + square crop
- Label OCR (Tesseract.js, lazy-loaded) → model/brand chips, editable
- 10 categories × 10 symptoms + free text → ranked guide searches
  (YouTube fix/teardown/open-casing angles, iFixit, Google, DuckDuckGo,
  ManualsLib, manufacturer support, Jumia + AliExpress parts)
- Live iFixit API results (keyless; verified 2026-12-21 — CORS reflects
  origin. Note: API sends a deprecation header, sunset 2027-01-01, so the
  app falls back to the iFixit search link if live fetch fails)
- Repair companion: category safety warnings, tools checklist,
  hidden-fasteners guide (clips/glue/screws under labels — general
  know-how, labelled as such), step checklist with progress,
  teardown photo log (IndexedDB, on-device only) with reassembly reverse view
- Repair history, shareable search-pack link (`#pack=…`)
- Preloaded demo: "LED hand torch flickering + won't open"
- PWA, custom SVG icons, zero emoji UI, hub footer

## Tests
- `node test-unit.js` — 45/45 (query builder, OCR cleanup, checklists, pack)
- `node test-browser.js` — 27/27 (upload fixture, demo links, iFixit render
  via intercepted fixture, companion, photo log, history, no-emoji, 360px)

## Publish (owner steps)
1. Create empty public repo **`fixam`** on GitHub (no README).
2. Say "done" — Muse pushes `main` + `gh-pages`, verifies
   https://iambangees.github.io/fixam/ live, adds hub entry (39 → 40)
   and bumps the services-page project count.
