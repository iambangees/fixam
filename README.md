# FixAm — find the guide, fix it yourself

Snap/upload a photo of the broken thing, say what's wrong, and FixAm pulls
**real** repair guides made by real people: live iFixit guides, ranked
YouTube teardown/fix searches, manuals, forums and spare-parts searches.
It never invents instructions — guides are linked, searches are labelled.

Born 2026-12-21 from a Temu hand torch that started shaking/flickering,
with two screws removed and a shell that still wouldn't open.

## Features
- **v2 image intelligence** — on-device CLIP zero-shot identification
  (Xenova/clip-vit-base-patch32, q8/WASM, ~154 MB one-time download with
  explicit consent, cached; photo never uploaded by FixAm): 26 device
  labels + 14 attribute labels, top guesses as tappable chips with
  confidence, auto-fill category/device, up to 4 angles merged,
  dominant colours + photo-quality tips ("What FixAm sees")
- **Reverse image search launchers** — Google Lens / Bing Visual /
  Yandex / TinEye: copy-or-download prepared photo + open engine to
  paste/upload (user's explicit tap; FixAm never hosts the photo), or
  one-tap upload-by-URL when a public image URL is pasted
- **Same/similar product matching** — Google Shopping, Temu, AliExpress,
  Jumia + identify-this searches built from detected label + OCR model
  + colour + attributes; guide queries refined the same way
- Honest Lens gap, stated in UI: FixAm guesses on-device, it has no
  web image index; Lens/Bing/Yandex provide the true matching
- Photo capture/upload with rotate + square crop, multi-angle (max 4)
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
- `node test-unit.js` — 76/76 (query builder, OCR, vision labels/merge,
  reverse launchers, similar-product, colours, checklists, pack)
- `node test-browser.js` — 44/44 (upload + multi-angle, mocked CLIP
  identify/chips/autofill, reverse launchers, similar links, demo,
  iFixit render via intercepted fixture, companion, no-emoji, 360px).
  Real CLIP download not provable from sandbox (CDN unreachable there);
  model/dtype/size verified against Hugging Face file tree 2026-12-21

## Publish (owner steps)
1. Create empty public repo **`fixam`** on GitHub (no README).
2. Say "done" — Muse pushes `main` + `gh-pages`, verifies
   https://iambangees.github.io/fixam/ live, adds hub entry (39 → 40)
   and bumps the services-page project count.
