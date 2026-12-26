/* FixAm app — photo + symptom -> real guide links + repair companion.
   No invented instructions: guides are linked, searches are labelled. */
(function () {
  "use strict";
  var C = window.FixAmCore, I = window.FixAmIcons;
  if (!C || !I) { window.__fixamBroken = true; return; }
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;"); };

  /* Null-safe binding: a stale cached page missing new elements must
     never kill the whole app (v2 HTML + v3 JS did exactly that). */
  function on(id, ev, fn) { var el = $(id); if (el) el.addEventListener(ev, fn); }
  var state = { category: "torch", symptom: "", detailTerms: [],
                lang: (function () { try {
                  return localStorage.getItem("fixam-lang") === "pidgin" ? "pidgin" : "en";
                } catch (e) { return "en"; } })(),
                photo: null, rotation: 0,
                squareCrop: false, lastInput: null, reverseLog: false,
                photos: [], photoIndex: 0, vision: null, visionAttrs: [],
                selectedAttrs: [], colours: [], ocrModel: "",
                visionSource: "", manualCategory: false, manualDevice: false,
                identifyToken: 0, quickRunning: false };
  var checks = {};   // checklist state, persisted
  try { checks = JSON.parse(localStorage.getItem("fixam-checks") || "{}"); } catch (e) {}

  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }
  function saveChecks() {
    try { localStorage.setItem("fixam-checks", JSON.stringify(checks)); } catch (e) {}
  }

  /* ---------- tabs ---------- */
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.remove("active"); });
      tab.classList.add("active");
      $("tab-" + tab.dataset.tab).classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
  function showTab(name) {
    document.querySelector('.tab[data-tab="' + name + '"]').click();
  }

  /* ---------- pickers ---------- */
  function renderPickers() {
    $("catGrid").innerHTML = C.CATEGORIES.map(function (c) {
      return '<button class="pick' + (state.category === c.id ? " sel" : "") +
        '" data-cat="' + c.id + '" role="radio" aria-checked="' + (state.category === c.id) + '">' +
        I.icon(c.icon, 16) + esc(c.label) + "</button>";
    }).join("");
    $("symGrid").innerHTML = C.symptomsByGroup().map(function (g) {
      return '<p class="sym-group">' + esc(state.lang === "pidgin" ? g.pidgin : g.label) +
        '</p><div class="chip-grid">' + g.symptoms.map(function (s) {
          var main = C.symptomLabel(s, state.lang);
          var sub = state.lang === "pidgin" ? s.label : s.pidgin;
          return '<button class="pick sym-pick' + (state.symptom === s.id ? " sel" : "") +
            '" data-sym="' + s.id + '" role="radio" aria-checked="' + (state.symptom === s.id) + '">' +
            I.icon(s.icon || "wrench", 15) + "<span>" + esc(main) +
            '<small>' + esc(sub) + "</small></span></button>";
        }).join("") + "</div>";
    }).join("");
    document.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.category = b.dataset.cat; state.manualCategory = true;
        renderPickers(); renderCompanion();
        if (state.symptom) findGuides(currentInput());
      });
    });
    document.querySelectorAll("[data-sym]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (state.symptom !== b.dataset.sym) state.detailTerms = [];
        state.symptom = b.dataset.sym;
        renderPickers();
        /* One tap = guides instantly, from ANY state (symptom-first
           included). No model, no waiting, no dead tap. */
        findGuides(currentInput());
      });
    });
    renderSymDetails();
    syncLangToggle();
  }
  /* Detail chips for the chosen symptom: tap all that fit, guides
     re-rank instantly. Optional — the first tap already worked. */
  function renderSymDetails() {
    var box = $("symDetails"); if (!box) return;
    var sym = C.symById(state.symptom);
    if (!sym || !sym.details || !sym.details.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = '<p class="field-label">' + I.icon("target", 15) + " " +
      (state.lang === "pidgin"
        ? "Add small detail — tap all wey fit (no be by force)"
        : "Add details — tap all that fit (optional, sharpens the search)") +
      '</p><div class="chips">' + sym.details.map(function (d) {
        var on2 = state.detailTerms.indexOf(d.query) >= 0;
        return '<button class="chip detail-chip" data-detail="' + esc(d.query) +
          '" aria-pressed="' + on2 + '">' + (on2 ? I.icon("check", 13) + " " : "") +
          esc(state.lang === "pidgin" ? d.pidgin : d.label) + "</button>";
      }).join("") + "</div>";
    box.querySelectorAll("[data-detail]").forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.dataset.detail, i = state.detailTerms.indexOf(q);
        if (i >= 0) state.detailTerms.splice(i, 1); else state.detailTerms.push(q);
        state.detailTerms = C.detailTerms(state.symptom, state.detailTerms);
        renderSymDetails();
        /* Re-rank locally: detail terms change ranking + searches,
           not the iFixit device query — no refetch needed. */
        findGuides(currentInput(), { noScroll: true, skipFetch: true });
      });
    });
  }
  function syncLangToggle() {
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      var active = b.dataset.lang === state.lang;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    var hint = $("langHint"); if (hint) hint.hidden = state.lang !== "pidgin";
  }
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.lang = b.dataset.lang;
      try { localStorage.setItem("fixam-lang", state.lang); } catch (e) {}
      renderPickers();
    });
  });

  /* ---------- photo ---------- */
  function drawPhoto() {
    if (!state.photo) return;
    var img = state.photo, cv = $("photoCanvas"), ctx = cv.getContext("2d");
    var rot = state.rotation % 360, swap = rot === 90 || rot === 270;
    var maxSide = 1100;
    var scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    if (state.squareCrop) {
      var side = Math.min(w, h);
      cv.width = side; cv.height = side;
      ctx.save();
      ctx.translate(side / 2, side / 2); ctx.rotate(rot * Math.PI / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      cv.width = swap ? h : w; cv.height = swap ? w : h;
      ctx.save();
      ctx.translate(cv.width / 2, cv.height / 2); ctx.rotate(rot * Math.PI / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    cv.hidden = false; $("photoEmpty").hidden = true; $("photoTools").hidden = false;
  }
  function renderThumbs() {
    var box = $("photoThumbs");
    box.hidden = state.photos.length < 2;
    box.innerHTML = state.photos.map(function (p, i) {
      return '<button class="thumb' + (i === state.photoIndex ? " sel" : "") +
        '" data-thumb="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' +
        state.photos.length + '"><img src="' + p.thumb + '" alt="">' +
        '<span class="n">' + (i + 1) + "/" + state.photos.length + "</span></button>";
    }).join("");
    box.querySelectorAll("[data-thumb]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.photoIndex = +b.dataset.thumb;
        state.photo = state.photos[state.photoIndex].img;
        state.rotation = 0; drawPhoto(); renderThumbs(); renderSees();
      });
    });
  }
  function loadPhoto(file, isAngle) {
    if (!file) return;
    if (isAngle && state.photos.length >= 4) {
      toast("Four angles max — that's plenty for one guess."); return;
    }
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var tc = document.createElement("canvas");
      var ts = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
      tc.width = Math.max(1, img.naturalWidth * ts);
      tc.height = Math.max(1, img.naturalHeight * ts);
      tc.getContext("2d").drawImage(img, 0, 0, tc.width, tc.height);
      var entry = { img: img, thumb: tc.toDataURL("image/jpeg", 0.8) };
      if (isAngle && state.photos.length) state.photos.push(entry);
      else state.photos = [entry];
      state.photoIndex = state.photos.length - 1;
      state.photo = img; state.rotation = 0; state.squareCrop = false;
      state.vision = null; state.visionAttrs = []; state.selectedAttrs = [];
      state.visionSource = "";
      $("cropBtn").setAttribute("aria-pressed", "false");
      drawPhoto(); renderThumbs(); renderSees(); renderReverse();
      toast(isAngle ? "Angle " + state.photos.length + " added. Guides below are instant; Smart ID merges angles in the background."
                    : "Photo added. Tap a symptom for instant guides — Smart ID runs in the background.");
      maybeAutoSmartId();
    };
    img.onerror = function () { toast("That file didn't load as a photo. Try another."); };
    img.src = url;
  }
  on("cameraInput", "change", function (e) { loadPhoto(e.target.files[0]); e.target.value = ""; });
  on("uploadInput", "change", function (e) { loadPhoto(e.target.files[0]); e.target.value = ""; });
  on("angleInput", "change", function (e) { loadPhoto(e.target.files[0], true); e.target.value = ""; });
  on("rotateBtn", "click", function () {
    state.rotation = (state.rotation + 90) % 360; drawPhoto();
  });
  on("cropBtn", "click", function () {
    state.squareCrop = !state.squareCrop;
    $("cropBtn").setAttribute("aria-pressed", String(state.squareCrop));
    drawPhoto();
  });
  on("photoClear", "click", function () {
    state.photo = null; state.photos = []; state.photoIndex = 0;
    state.identifyToken++; state.quickRunning = false;
    state.vision = null; state.visionAttrs = []; state.selectedAttrs = [];
    state.visionSource = "";
    state.colours = []; state.ocrModel = "";
    $("photoCanvas").hidden = true; $("photoEmpty").hidden = false;
    $("photoTools").hidden = true; $("ocrBox").hidden = true;
    $("visionBox").hidden = true; $("reverseBox").hidden = true;
    renderThumbs();
    $("cameraInput").value = ""; $("uploadInput").value = "";
  });

  /* ---------- OCR (Tesseract.js, lazy) ---------- */
  var tesseractLoading = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve();
    if (tesseractLoading) return tesseractLoading;
    tesseractLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      s.onload = resolve;
      s.onerror = function () { tesseractLoading = null; reject(new Error("cdn")); };
      document.head.appendChild(s);
    });
    return tesseractLoading;
  }
  on("ocrBtn", "click", function () {
    if (!state.photo) return;
    $("ocrBox").hidden = false;
    $("ocrStatus").textContent = "Loading text reader (first time downloads a few MB)…";
    $("ocrChips").innerHTML = ""; $("ocrText").value = "";
    loadTesseract().then(function () {
      $("ocrStatus").textContent = "Reading label…";
      return window.Tesseract.recognize($("photoCanvas"), "eng", {
        logger: function (m) {
          if (m.status === "recognizing text")
            $("ocrStatus").textContent = "Reading label… " + Math.round(m.progress * 100) + "%";
        }
      });
    }).then(function (res) {
      var raw = (res && res.data && res.data.text) || "";
      var cand = C.ocrCandidates(raw);
      $("ocrText").value = cand.cleaned;
      if (!cand.cleaned) {
        $("ocrStatus").textContent = "No readable text found — try closer, brighter, straight-on.";
        return;
      }
      $("ocrStatus").textContent = "Tap a chip to use it:";
      var chips = cand.models.concat(cand.words);
      $("ocrChips").innerHTML = chips.length ? chips.map(function (t) {
        return '<button class="chip" data-ocr="' + esc(t) + '">' + esc(t) + "</button>";
      }).join("") : '<span class="muted">No model-like text spotted — edit below or type the name yourself.</span>';
      if (cand.models.length) state.ocrModel = cand.models[0];
      document.querySelectorAll("[data-ocr]").forEach(function (b) {
        b.addEventListener("click", function () {
          state.ocrModel = b.dataset.ocr;
          var cur = $("deviceInput").value.trim();
          $("deviceInput").value = cur ? cur + " " + b.dataset.ocr : b.dataset.ocr;
          toast("Added “" + b.dataset.ocr + "” to device name.");
        });
      });
    }).catch(function () {
      $("ocrStatus").textContent = "Text reader couldn't load (network?). Type the model from the label yourself — searches work the same.";
    });
  });

  /* ---------- v2: what FixAm sees (colours, quality, CLIP) ---------- */
  function sampleColours() {
    if (!state.photo) { state.colours = []; return { brightness: null }; }
    var cv = document.createElement("canvas"); cv.width = 48; cv.height = 48;
    var ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(state.photo, 0, 0, 48, 48);
    var data;
    try { data = ctx.getImageData(0, 0, 48, 48).data; } catch (e) { return { brightness: null }; }
    var pixels = [], bright = 0, n = 0;
    for (var i = 0; i < data.length; i += 16) {
      pixels.push([data[i], data[i + 1], data[i + 2]]);
      bright += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255; n++;
    }
    state.colours = C.dominantColours(pixels, 3);
    return { brightness: n ? bright / n : null };
  }
  function renderSees() {
    if (!state.photo) { $("visionBox").hidden = true; return; }
    $("visionBox").hidden = false;
    var meta = sampleColours();
    var img = state.photo;
    $("visionColours").innerHTML = state.colours.length ?
      '<div class="colours"><span class="muted">' + I.icon("palette", 15) + " Colours:</span>" +
      state.colours.map(function (c) {
        return '<span class="swatch"><i style="background:' + esc(c.hex) + '"></i>' +
          esc(c.name) + " " + Math.round(c.share * 100) + "%</span>";
      }).join("") + "</div>" : "";
    $("visionTips").innerHTML = C.imageQualityTips({
      width: img.naturalWidth, height: img.naturalHeight,
      brightness: meta.brightness, photoCount: state.photos.length
    }).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    if (!state.vision && !state.quickRunning) {
      $("visionStatus").textContent = "Guides below are instant — Smart ID is only a helper.";
      $("visionGuesses").innerHTML = ""; $("visionAttrs").innerHTML = "";
    }
  }

  /* v3: Smart ID (tiny MobileNet, background) + Deep identify
     (optional 154 MB CLIP). Guides NEVER wait for either. */
  var classifierPromises = {};
  function loadClassifier(kind, token) {
    var mock = kind === "quick" ? window.__fixamMockQuickClassifier
                                : window.__fixamMockClassifier;
    if (mock) return Promise.resolve(mock);
    if (classifierPromises[kind]) return classifierPromises[kind];
    var model = kind === "quick" ? C.QUICK_MODEL : C.DEEP_MODEL;
    classifierPromises[kind] = (async function () {
      var tf = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.web.min.js");
      if (tf.env) tf.env.allowLocalModels = false;
      var seen = {};
      return tf.pipeline(model.task, model.id, {
        dtype: model.dtype, device: model.device,
        progress_callback: function (p) {
          if (token !== state.identifyToken) return;
          if (p && p.file && p.total) seen[p.file] = { loaded: p.loaded || 0, total: p.total };
          var loaded = 0, total = 0;
          Object.keys(seen).forEach(function (k) { loaded += seen[k].loaded; total += seen[k].total; });
          if (total > 0) {
            var pct = Math.min(100, Math.round(loaded / total * 100));
            $("visionProgress").style.width = pct + "%";
            $("visionStatus").textContent = (kind === "quick" ?
              "Smart ID downloading in background… " + pct + "% (~6 MB once, then cached). Guides below don't wait." :
              "Deep model downloading… " + pct + "% (154 MB once, then cached). Guides below don't wait.");
          }
        }
      });
    })();
    classifierPromises[kind].catch(function () { classifierPromises[kind] = null; });
    return classifierPromises[kind];
  }
  function photoDataUrl(entry) {
    var img = entry.img, cv = document.createElement("canvas");
    var s = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
    cv.width = Math.max(1, Math.round(img.naturalWidth * s));
    cv.height = Math.max(1, Math.round(img.naturalHeight * s));
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.88);
  }
  function applyGuess(g, quiet) {
    if (!g) return;
    if (g.category && !state.manualCategory) state.category = g.category;
    else if (g.category && !quiet) state.category = g.category;
    renderPickers(); renderCompanion();
    if (g.device && (!state.manualDevice || !quiet)) $("deviceInput").value = g.device;
    if (!quiet) toast("Using guess: " + g.label + ". Check it, then find guides.");
    /* If guides are already on screen, refresh them with the guess —
       no scroll jump, the tutorial just gets sharper. */
    if (!$("results").hidden && state.lastInput)
      findGuides(currentInput(), { noScroll: true });
  }
  function renderVision() {
    var guesses = (state.vision || []).slice(0, 5);
    $("visionGuesses").innerHTML = guesses.length ?
      '<p class="field-label">' +
      (state.visionSource === "deep" ? "Deep identify guesses" : "Smart ID guesses") +
      " — tap to use</p>" + guesses.map(function (g, i) {
        return '<button class="guess' + (i === 0 ? " top" : "") + '" data-guess="' + i + '">' +
          "<span>" + esc(g.label) + '</span><span class="bar"><i style="width:' +
          Math.max(2, Math.round(g.score * 100)) + '%"></i></span>' +
          '<span class="pct">' + Math.round(g.score * 100) + "%</span></button>";
      }).join("") : "";
    document.querySelectorAll("[data-guess]").forEach(function (b) {
      b.addEventListener("click", function () { applyGuess(guesses[+b.dataset.guess]); });
    });
    var attrs = C.pickAttributes(state.visionAttrs || [], 4);
    $("visionAttrs").innerHTML = attrs.length ?
      '<p class="field-label">Details spotted — tap to add to search</p><div class="chips">' +
      attrs.map(function (a) {
        var on = state.selectedAttrs.indexOf(a.query) >= 0;
        return '<button class="chip attr-chip" data-attr="' + esc(a.query) +
          '" aria-pressed="' + on + '">' + esc(a.label) + " " +
          Math.round(a.score * 100) + "%</button>";
      }).join("") + "</div>" : "";
    document.querySelectorAll("[data-attr]").forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.dataset.attr, idx = state.selectedAttrs.indexOf(q);
        if (idx >= 0) state.selectedAttrs.splice(idx, 1);
        else state.selectedAttrs.push(q);
        renderVision();
      });
    });
  }
  function smartOptedOut() {
    try { return localStorage.getItem("fixam-smart-optout") === "1"; }
    catch (e) { return false; }
  }
  function setSmartButtons(running, canRun) {
    $("smartCancelBtn").hidden = !running;
    $("smartRunBtn").hidden = !canRun;
  }
  async function runQuickIdentify() {
    if (!state.photos.length || state.quickRunning) return;
    try { localStorage.removeItem("fixam-smart-optout"); } catch (e) {}
    var token = ++state.identifyToken;
    state.quickRunning = true;
    $("visionBox").hidden = false;
    $("visionConsent").hidden = true;
    $("visionProgressWrap").hidden = false;
    $("visionProgress").style.width = "4%";
    setSmartButtons(true, false);
    $("visionStatus").textContent =
      "Smart ID in background (~6 MB once, then cached) — guides below are instant, don't wait for this.";
    try {
      var classifier = await loadClassifier("quick", token);
      var perPhoto = [];
      for (var i = 0; i < state.photos.length; i++) {
        if (token !== state.identifyToken) return;
        perPhoto.push(await classifier(photoDataUrl(state.photos[i]), { top_k: 10 }));
      }
      if (token !== state.identifyToken) return;
      state.vision = C.mapQuickResults(perPhoto);
      state.visionSource = "quick";
      $("visionProgress").style.width = "100%";
      var top = state.vision[0];
      $("visionStatus").textContent = top ?
        "Smart ID top guess: " + top.label + " (" + Math.round(top.score * 100) +
        "%). Guess, not certainty — tap the right one, or just use the guides." :
        "Smart ID couldn't name it confidently. No wahala — category chips, label OCR and reverse search still work, guides are instant.";
      renderVision();
      if (top && top.score >= 0.25) applyGuess(top, true);
    } catch (err) {
      if (token !== state.identifyToken) return;
      $("visionStatus").textContent =
        "Smart ID couldn't load (network or weak phone). Guides, OCR and reverse search still work fully — nothing is blocked.";
      setSmartButtons(false, true);
    } finally {
      if (token === state.identifyToken) {
        state.quickRunning = false;
        setSmartButtons(false, !state.vision);
        setTimeout(function () { $("visionProgressWrap").hidden = true; }, 700);
      }
    }
  }
  function maybeAutoSmartId() {
    if (!state.photos.length) return;
    var conn = navigator.connection || null;
    var lowMem = navigator.deviceMemory && navigator.deviceMemory <= 2;
    if (lowMem && !smartOptedOut()) {
      setSmartButtons(false, true);
      $("visionStatus").textContent = "Smart ID paused on this phone to keep things smooth. Guides are instant; tap Run Smart ID if you want it.";
      return;
    }
    if (!C.shouldAutoIdentify(conn, smartOptedOut())) {
      setSmartButtons(false, true);
      $("visionStatus").textContent = smartOptedOut() ?
        "Smart ID is off (you cancelled it). Guides are instant; tap Run Smart ID anytime." :
        "Smart ID paused to save your data (slow connection / Data Saver). Guides are instant; tap Run Smart ID if you want it.";
      return;
    }
    runQuickIdentify();
  }
  async function runDeepIdentify() {
    if (!state.photos.length) return;
    var token = ++state.identifyToken;
    state.quickRunning = false;
    $("visionConsent").hidden = true;
    $("visionProgressWrap").hidden = false;
    $("visionProgress").style.width = "4%";
    setSmartButtons(false, false);
    $("visionStatus").textContent = "Loading deep model (optional upgrade)… guides below don't wait.";
    try {
      var classifier = await loadClassifier("deep", token);
      try { localStorage.setItem("fixam-deep-consent", "1"); } catch (e) {}
      var catPrompts = C.VISION_LABELS.map(function (l) { return l.prompt; });
      var attrPrompts = C.ATTRIBUTE_LABELS.map(function (l) { return l.prompt; });
      var perPhoto = [], perPhotoAttr = [];
      for (var i = 0; i < state.photos.length; i++) {
        if (token !== state.identifyToken) return;
        $("visionStatus").textContent = "Deep identify looking at photo " + (i + 1) +
          " of " + state.photos.length + "…";
        var url = photoDataUrl(state.photos[i]);
        perPhoto.push(await classifier(url, catPrompts));
        perPhotoAttr.push(await classifier(url, attrPrompts));
      }
      if (token !== state.identifyToken) return;
      state.vision = C.mergeVisionResults(perPhoto, "category");
      state.visionAttrs = C.mergeVisionResults(perPhotoAttr, "attribute");
      state.visionSource = "deep";
      state.selectedAttrs = C.pickAttributes(state.visionAttrs, 2)
        .map(function (a) { return a.query; });
      $("visionProgress").style.width = "100%";
      var top = state.vision[0];
      $("visionStatus").textContent = top ?
        "Deep identify top guess: " + top.label + " (" + Math.round(top.score * 100) +
        "%). Guesses, not certainty — tap the right one." : "No clear deep guess.";
      renderVision();
      if (top && top.score >= 0.3) applyGuess(top, true);
    } catch (err) {
      if (token !== state.identifyToken) return;
      $("visionStatus").textContent = "Deep model couldn't load or run (network, storage or weak phone). " +
        "No wahala — Smart ID, OCR, reverse search and guides still work fully.";
    } finally {
      if (token === state.identifyToken)
        setTimeout(function () { $("visionProgressWrap").hidden = true; }, 700);
    }
  }
  on("smartBtn", "click", runQuickIdentify);
  on("smartRunBtn", "click", runQuickIdentify);
  on("smartCancelBtn", "click", function () {
    state.identifyToken++;
    state.quickRunning = false;
    try { localStorage.setItem("fixam-smart-optout", "1"); } catch (e) {}
    $("visionProgressWrap").hidden = true;
    setSmartButtons(false, true);
    $("visionStatus").textContent =
      "Smart ID cancelled — it won't auto-run again. Guides are instant; tap Run Smart ID if you change your mind.";
  });
  on("deepBtn", "click", function () {
    if (!state.photos.length) return;
    $("visionBox").hidden = false;
    var consented = false;
    try { consented = localStorage.getItem("fixam-deep-consent") === "1"; } catch (e) {}
    if (consented) { runDeepIdentify(); return; }
    $("visionConsentText").textContent = C.DEEP_MODEL.note +
      " Model: CLIP ViT-B/32 (q8, WASM). This is optional — Smart ID and guides already work without it.";
    $("visionConsent").hidden = false;
    $("visionBox").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  on("visionYes", "click", runDeepIdentify);
  on("visionNo", "click", function () {
    $("visionConsent").hidden = true;
    $("visionStatus").textContent = "Deep identify skipped. Smart ID + reverse search + instant guides still get you there.";
  });
  on("guidesNowBtn", "click", function () {
    findGuides(currentInput());
  });

  /* ---------- reverse image search launchers ---------- */
  function preparedBlob() {
    return new Promise(function (resolve) {
      $("photoCanvas").toBlob(function (b) { resolve(b); }, "image/jpeg", 0.9);
    });
  }
  async function launchReverse(engine) {
    var status = $("reverseStatus");
    if (engine.byUrl) {
      status.textContent = "Opening " + engine.name + " with your public image URL…";
      window.open(engine.byUrl, "_blank", "noopener");
      return;
    }
    if (!state.photo) { toast("Add a photo first."); return; }
    var copied = false, downloaded = false;
    try {
      var blob = await preparedBlob();
      if (blob && navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/jpeg": blob })]);
          copied = true;
        } catch (e) { /* clipboard image unsupported — download instead */ }
      }
      if (!copied && blob) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "fixam-photo.jpg";
        document.body.appendChild(a); a.click(); a.remove();
        downloaded = true;
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }
    } catch (e) { /* still open engine with instruction */ }
    status.textContent = engine.name + ": " + engine.instruction +
      (copied ? " Your photo is copied — paste it there." :
       downloaded ? " Your prepared photo downloaded as fixam-photo.jpg — upload it there." :
       " Upload your photo there.");
    window.open(engine.landing, "_blank", "noopener");
  }
  function renderReverse() {
    if (!state.photo && !$("publicUrlInput").value.trim()) {
      $("reverseBox").hidden = true; return;
    }
    $("reverseBox").hidden = false;
    var engines = C.reverseLaunchers($("publicUrlInput").value);
    $("reverseList").innerHTML = engines.map(function (e, i) {
      return '<button class="reverse-btn" data-reverse="' + i + '">' +
        '<span class="qicon">' + I.icon("images", 19) + "</span><span><h4>" +
        esc(e.name) + (e.byUrl ? " — one tap" : "") + "</h4><p>" + esc(e.strength) +
        "</p></span>" + '<span class="ext">' + I.icon("external", 16) + "</span></button>";
    }).join("");
    document.querySelectorAll("[data-reverse]").forEach(function (b) {
      b.addEventListener("click", function () { launchReverse(engines[+b.dataset.reverse]); });
    });
  }
  on("publicUrlInput", "input", renderReverse);

  /* ---------- guide finder ---------- */
  function currentInput() {
    var top = state.vision && state.vision[0];
    return { device: $("deviceInput").value, category: state.category,
             symptom: state.symptom, details: $("detailsInput").value,
             detailTerms: state.detailTerms.slice(),
             visionLabel: top ? top.label : "",
             visionDevice: top ? top.device : "",
             attributes: state.selectedAttrs.slice(),
             ocrModel: state.ocrModel,
             colour: state.colours.length && state.colours[0].share > 0.35 ?
               state.colours[0].name : "" };
  }
  var SOURCE_ICON = { YouTube: "play", iFixit: "book", Web: "globe",
                      Manuals: "note", Parts: "cart", Shopping: "cart" };

  function queryCard(q) {
    return '<a class="query" href="' + esc(q.url) + '" target="_blank" rel="noopener">' +
      '<span class="qicon">' + I.icon(SOURCE_ICON[q.source] || "search", 19) + "</span>" +
      "<span><h4>" + esc(q.label) + "</h4><p>" + esc(q.why) + "</p>" +
      '<p class="qtext">' + esc(q.source) + " search: “" + esc(q.query) + "”</p></span>" +
      '<span class="ext">' + I.icon("external", 16) + "</span></a>";
  }
  function renderQueries(input) {
    $("similarList").innerHTML = C.dedupeQueries(C.similarQueries(input)).map(queryCard).join("");
    $("queryList").innerHTML = C.dedupeQueries(C.buildQueries(input)).map(function (q) {
      return '<a class="query" href="' + esc(q.url) + '" target="_blank" rel="noopener">' +
        '<span class="qicon">' + I.icon(SOURCE_ICON[q.source] || "search", 19) + "</span>" +
        "<span><h4>" + esc(q.label) + '</h4><p>' + esc(q.why) + "</p>" +
        '<p class="qtext">' + esc(q.source) + " search: “" + esc(q.query) + "”</p></span>" +
        '<span class="ext">' + I.icon("external", 16) + "</span></a>";
    }).join("");
  }

  function renderSafety(el, category) {
    el.innerHTML = C.safetyFor(category).map(function (s) {
      return '<div class="safety">' + I.icon("alert", 20) +
        "<div><strong>" + esc(s.title) + "</strong><p>" + esc(s.text) + "</p></div></div>";
    }).join("");
  }

  function fmtTime(sec) {
    if (!sec) return "";
    if (sec < 3600) return Math.round(sec / 60) + " min";
    return (Math.round(sec / 360) / 10) + " hrs";
  }
  var guideState = { results: [], input: null, sort: "best" };
  function renderGuides() {
    var box = $("ifixitBox");
    var ranked = C.rankGuides(guideState.results, guideState.input, guideState.sort);
    var sortRow = $("guideSort");
    if (sortRow) sortRow.hidden = ranked.length < 2;
    if (!ranked.length) return;
    box.innerHTML = ranked.map(function (r) {
      var g = r.guide;
      var img = g.image && (g.image.thumbnail || g.image["140x105"]);
      var time = "";
      if (g.time_required_min && g.time_required_max && g.time_required_min !== g.time_required_max)
        time = fmtTime(g.time_required_min) + "–" + fmtTime(g.time_required_max);
      else if (g.time_required_max) time = fmtTime(g.time_required_max);
      return '<a class="guide-card" href="' + esc(g.url) + '" target="_blank" rel="noopener">' +
        (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : "") +
        "<span><h4>" + esc(g.title) + "</h4>" +
        (g.summary ? "<p>" + esc(g.summary) + "</p>" : "") +
        '<span class="badges">' +
        (r.reasons.length ? '<span class="badge match">' + I.icon("target", 12) +
          "Matches: " + esc(r.reasons.join(", ")) + "</span>" : "") +
        (g.difficulty ? '<span class="badge">' + I.icon("gauge", 12) + esc(g.difficulty) + "</span>" : "") +
        (time ? '<span class="badge">' + I.icon("clock", 12) + esc(time) + "</span>" : "") +
        (g.category ? '<span class="badge">' + esc(g.category) + "</span>" : "") +
        '<span class="badge teal">Real guide on iFixit</span></span></span></a>';
    }).join("");
  }
  document.querySelectorAll(".sort-chip").forEach(function (b) {
    b.addEventListener("click", function () {
      guideState.sort = b.dataset.sort;
      document.querySelectorAll(".sort-chip").forEach(function (x) {
        x.classList.toggle("active", x === b);
      });
      renderGuides();
    });
  });
  function fetchIFixit(input) {
    var q = C.ifixitQuery(input), box = $("ifixitBox");
    guideState.input = input; guideState.results = [];
    var sortRow = $("guideSort"); if (sortRow) sortRow.hidden = true;
    box.innerHTML = '<p class="muted">Searching iFixit for “' + esc(q) + '”…</p>';
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 9000);
    fetch("https://www.ifixit.com/api/2.0/search/" + encodeURIComponent(q) +
          "?filter=guide&limit=12", ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(timer);
        var results = (data && data.results || []).filter(function (g) { return g.url; });
        if (!results.length) {
          box.innerHTML = '<p class="muted">No iFixit guide matches “' + esc(q) +
            '” yet — the YouTube teardowns below are your best bet for no-name gadgets.</p>';
          return;
        }
        guideState.results = results;
        renderGuides();
      })
      .catch(function () {
        clearTimeout(timer);
        box.innerHTML = '<p class="muted">Couldn\'t reach iFixit live (network or their API). ' +
          'Use the iFixit search link in the ranked list below instead.</p>';
      });
  }

  function findGuides(input, opts) {
    opts = opts || {};
    state.lastInput = input;
    var dev = C.devicePhrase(input), sym = C.symById(input.symptom);
    $("resultTitle").textContent = "Fixing: " + dev;
    $("resultSub").textContent = (sym ? C.symptomLabel(sym, state.lang) + " · " : "") +
      (input.detailTerms && input.detailTerms.length
        ? input.detailTerms.length + " detail" + (input.detailTerms.length > 1 ? "s" : "") + " added · " : "") +
      C.catById(input.category).label + " · guides by real people, linked not copied";
    renderSafety($("safetyBox"), input.category);
    renderQueries(input);
    $("results").hidden = false;
    if (!opts.skipFetch) fetchIFixit(input);
    else { guideState.input = input; renderGuides(); }
    renderCompanion();
    if (!opts.noScroll) $("results").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  on("findBtn", "click", function () {
    /* Instant, always. Category chip alone is enough to rank guides;
       photo/symptom/device only sharpen them. Never blocked by AI. */
    findGuides(currentInput());
  });
  on("deviceInput", "input", function () {
    state.manualDevice = true;
  });

  /* ---------- demo ---------- */
  on("demoBtn", "click", function () {
    $("deviceInput").value = C.DEMO.device;
    $("detailsInput").value = C.DEMO.details;
    state.category = C.DEMO.category; state.symptom = C.DEMO.symptom;
    state.detailTerms = ["flickers when shaken loose connection"];
    state.manualCategory = true; state.manualDevice = true;
    renderPickers(); showTab("find");
    findGuides(currentInput());
    toast(C.DEMO.label);
  });

  /* ---------- share pack ---------- */
  on("shareBtn", "click", function () {
    var input = state.lastInput || currentInput();
    var url = location.origin + location.pathname + "#pack=" + C.encodePack(input);
    var text = "FixAm search pack: " + C.devicePhrase(input) + " — " + url;
    if (navigator.share) {
      navigator.share({ title: "FixAm search pack", text: text, url: url })
        .catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        toast("Search pack link copied — whoever opens it sees these exact searches.");
      });
    } else { toast(url); }
  });

  /* ---------- history ---------- */
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem("fixam-history") || "[]"); }
    catch (e) { return []; }
  }
  function renderHistory() {
    var hist = loadHistory();
    $("historyEmpty").hidden = hist.length > 0;
    $("historyList").innerHTML = hist.map(function (h, i) {
      var sym = C.symById(h.symptom);
      return '<div class="hist-item"><div><h4>' + esc(C.devicePhrase(h)) + "</h4><p>" +
        esc(C.catById(h.category).label) + (sym ? " · " + esc(sym.label) : "") +
        " · " + new Date(h.when).toLocaleDateString() + "</p></div>" +
        '<div class="row"><button class="btn small" data-open="' + i + '">Open</button>' +
        '<button class="btn small danger" data-del="' + i + '" aria-label="Delete">' +
        I.icon("trash", 15) + "</button></div></div>";
    }).join("");
    document.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var h = loadHistory()[+b.dataset.open]; if (!h) return;
        $("deviceInput").value = h.device || "";
        $("detailsInput").value = h.details || "";
        state.category = h.category; state.symptom = h.symptom || "";
        state.detailTerms = C.detailTerms(state.symptom, h.detailTerms);
        renderPickers(); showTab("find"); findGuides(currentInput());
      });
    });
    document.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var hist2 = loadHistory(); hist2.splice(+b.dataset.del, 1);
        localStorage.setItem("fixam-history", JSON.stringify(hist2));
        renderHistory(); toast("Removed from history.");
      });
    });
  }
  on("saveBtn", "click", function () {
    var input = state.lastInput || currentInput();
    var hist = loadHistory();
    hist.unshift({ device: input.device, category: input.category,
                   symptom: input.symptom, details: input.details,
                   detailTerms: input.detailTerms || [], when: Date.now() });
    localStorage.setItem("fixam-history", JSON.stringify(hist.slice(0, 30)));
    renderHistory(); toast("Saved. Find it in History, companion checklists ready.");
  });

  /* ---------- companion ---------- */
  function checkItem(key, label) {
    var done = !!checks[key];
    return '<label class="check' + (done ? " done" : "") + '">' +
      '<input type="checkbox" data-check="' + esc(key) + '"' + (done ? " checked" : "") + ">" +
      "<span>" + esc(label) + "</span></label>";
  }
  function bindChecks(scope) {
    scope.querySelectorAll("[data-check]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        checks[cb.dataset.check] = cb.checked; saveChecks();
        cb.closest(".check").classList.toggle("done", cb.checked);
        updateProgress();
      });
    });
  }
  function updateProgress() {
    var boxes = $("stepList").querySelectorAll("input[type=checkbox]");
    var done = 0;
    boxes.forEach(function (b) { if (b.checked) done++; });
    $("stepProgress").style.width = boxes.length ? (done / boxes.length * 100) + "%" : "0";
  }
  function renderCompanion() {
    var input = state.lastInput || currentInput();
    renderSafety($("compSafety"), input.category);
    $("toolList").innerHTML = C.toolsFor(input.category).map(function (t, i) {
      return checkItem("tool-" + input.category + "-" + i, t);
    }).join("");
    $("fastenerList").innerHTML = C.HIDDEN_FASTENERS.map(function (f) {
      return '<div class="fastener"><strong>' + esc(f.title) + "</strong><p>" +
        esc(f.text) + "</p></div>";
    }).join("");
    $("stepList").innerHTML = C.checklistFor(input).map(function (s, i) {
      return checkItem("step-" + i, s);
    }).join("");
    bindChecks($("toolList")); bindChecks($("stepList"));
    updateProgress();
  }

  /* ---------- teardown photo log (IndexedDB) ---------- */
  var dbPromise = null;
  function db() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var req = indexedDB.open("fixam", 1);
      req.onupgradeneeded = function () {
        req.result.createObjectStore("log", { keyPath: "id", autoIncrement: true });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }
  function logTx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        var tx = d.transaction("log", mode), store = tx.objectStore("log");
        var out = fn(store);
        tx.oncomplete = function () { resolve(out && out.result); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }
  function renderLog() {
    logTx("readonly", function (s) { return s.getAll(); }).then(function (items) {
      items = items || [];
      if (state.reverseLog) items = items.slice().reverse();
      $("logEmpty").hidden = items.length > 0;
      $("logList").innerHTML = items.map(function (it, idx) {
        var stepNo = state.reverseLog ? items.length - idx : idx + 1;
        return '<div class="log-item"><img src="' + it.img + '" alt="Teardown step photo">' +
          '<div class="meta"><div class="when">' +
          (state.reverseLog ? "Reassembly step " : "Teardown step ") + stepNo +
          " · " + new Date(it.when).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) +
          '</div><textarea rows="2" data-note="' + it.id +
          '" placeholder="Note: which screws/cables were here?">' + esc(it.note || "") +
          '</textarea></div><button class="btn small danger" data-logdel="' + it.id +
          '" aria-label="Delete photo">' + I.icon("trash", 15) + "</button></div>";
      }).join("");
      document.querySelectorAll("[data-note]").forEach(function (ta) {
        ta.addEventListener("change", function () {
          var id = +ta.dataset.note, val = ta.value;
          logTx("readonly", function (s) { return s.get(id); }).then(function (rec) {
            if (!rec) return; rec.note = val;
            return logTx("readwrite", function (s) { return s.put(rec); });
          });
        });
      });
      document.querySelectorAll("[data-logdel]").forEach(function (b) {
        b.addEventListener("click", function () {
          logTx("readwrite", function (s) { return s.delete(+b.dataset.logdel); })
            .then(renderLog);
        });
      });
    }).catch(function () {
      $("logEmpty").hidden = false;
      $("logEmpty").textContent = "Photo log storage isn't available in this browser.";
    });
  }
  on("logInput", "change", function (e) {
    var file = e.target.files[0]; if (!file) return;
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var cv = document.createElement("canvas");
      var scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      cv.width = img.naturalWidth * scale; cv.height = img.naturalHeight * scale;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      logTx("readwrite", function (s) {
        return s.add({ img: cv.toDataURL("image/jpeg", 0.82), note: "", when: Date.now() });
      }).then(function () { renderLog(); toast("Logged. Future-you says thanks."); });
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = "";
  });
  on("reverseBtn", "click", function () {
    state.reverseLog = !state.reverseLog;
    $("reverseBtn").setAttribute("aria-pressed", String(state.reverseLog));
    renderLog();
    toast(state.reverseLog ? "Reassembly view: last photo first. Work backwards."
                           : "Teardown order restored.");
  });

  /* ---------- init ---------- */
  I.hydrate(document);
  renderPickers();
  renderCompanion();
  renderHistory();
  renderLog();

  var packMatch = location.hash.match(/pack=([A-Za-z0-9\-_]+)/);
  if (packMatch) {
    var pack = C.decodePack(packMatch[1]);
    if (pack) {
      $("deviceInput").value = pack.device;
      $("detailsInput").value = pack.details;
      state.category = pack.category; state.symptom = pack.symptom;
      state.detailTerms = pack.detailTerms || [];
      renderPickers();
      findGuides(currentInput(), { noScroll: true });
      toast("Opened a shared FixAm search pack.");
    }
  }

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloadedForUpdate = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      /* New version took over: reload once so HTML/JS always match. */
      if (hadController && !reloadedForUpdate) {
        reloadedForUpdate = true; location.reload();
      }
    });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .then(function (reg) { reg.update().catch(function () {}); })
      .catch(function () {});
  }
  window.__fixam = { state: state, findGuides: findGuides, currentInput: currentInput,
                     runQuickIdentify: runQuickIdentify,
                     runDeepIdentify: runDeepIdentify,
                     maybeAutoSmartId: maybeAutoSmartId,
                     renderReverse: renderReverse,
                     renderSees: renderSees };
})();
