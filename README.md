# FixAm — find the guide, fix it yourself

Snap/upload a photo of the broken thing, say what's wrong, and FixAm pulls
**real** repair guides made by real people: live iFixit guides, ranked
YouTube teardown/fix searches, manuals, forums and spare-parts searches.
It never invents instructions — guides are linked, searches are labelled.

Born 2026-12-21 from a Temu hand torch that started shaking/flickering,
with two screws removed and a shell that still wouldn't open.

## Features
- **v3 instant-first** (owner feedback 2026-12-21: nobody waits on a
  model download for a tutorial) — guides NEVER wait for AI: category +
  symptom one tap (or "Find guides now") opens ranked guides instantly,
  photo optional. **Smart ID** runs in the background on photo:
  MobileNetV2 (onnx-community/mobilenet_v2_1.0_224-ONNX, q8/WASM,
  3.5 MB model, ~6 MB compressed transfer incl. runtime, verified
  2026-12-21, cached after; cancel button + opt-out, paused on Data
  Saver/2G), ImageNet labels mapped to FixAm categories, guesses as
  tappable chips, auto-fill, up to 4 angles merged, dominant colours
  + photo-quality tips ("What FixAm sees")
- **Deep identify (optional)** — on-device CLIP zero-shot
  (Xenova/clip-vit-base-patch32, q8/WASM, ~154 MB one-time, explicit
  consent, never default, never blocking): 26 device + 14 attribute
  labels. Photo never uploaded by FixAm either way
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
- `node test-unit.js` — 84/84 (query builder, OCR, quick/deep model
  sizes, ImageNet mapping, auto-id rules, vision merge, reverse
  launchers, similar-product, colours, checklists, pack)
- `node test-browser.js` — 55/55 (Smart ID auto-runs on photo mocked,
  one-tap symptom guides instant, deep consent 154 MB optional,
  cancel/opt-out, reverse launchers, similar links, demo, iFixit
  render via intercepted fixture, companion, no-emoji, 360px).
  Real model downloads not provable from sandbox (CDN unreachable
  there); model/dtype/sizes verified against Hugging Face + jsDelivr
  compressed transfer 2026-12-21

## Publish (owner steps)
1. Create empty public repo **`fixam`** on GitHub (no README).
2. Say "done" — Muse pushes `main` + `gh-pages`, verifies
   https://iambangees.github.io/fixam/ live, adds hub entry (39 → 40)
   and bumps the services-page project count.
