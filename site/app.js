/* FixAm app — photo + symptom -> real guide links + repair companion.
   No invented instructions: guides are linked, searches are labelled. */
(function () {
  "use strict";
  var C = window.FixAmCore, I = window.FixAmIcons;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;"); };

  var state = { category: "torch", symptom: "", photo: null, rotation: 0,
                squareCrop: false, lastInput: null, reverseLog: false,
                photos: [], photoIndex: 0, vision: null, visionAttrs: [],
                selectedAttrs: [], colours: [], ocrModel: "" };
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
    $("symGrid").innerHTML = C.SYMPTOMS.map(function (s) {
      return '<button class="pick' + (state.symptom === s.id ? " sel" : "") +
        '" data-sym="' + s.id + '" role="radio" aria-checked="' + (state.symptom === s.id) + '">' +
        esc(s.label) + "</button>";
    }).join("");
    document.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.category = b.dataset.cat; renderPickers(); renderCompanion();
      });
    });
    document.querySelectorAll("[data-sym]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.symptom = state.symptom === b.dataset.sym ? "" : b.dataset.sym;
        renderPickers();
      });
    });
  }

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
      $("cropBtn").setAttribute("aria-pressed", "false");
      drawPhoto(); renderThumbs(); renderSees(); renderReverse();
      toast(isAngle ? "Angle " + state.photos.length + " added. Identify merges all angles."
                    : "Photo added. Identify with AI, read the label, or describe it below.");
    };
    img.onerror = function () { toast("That file didn't load as a photo. Try another."); };
    img.src = url;
  }
  $("cameraInput").addEventListener("change", function (e) { loadPhoto(e.target.files[0]); e.target.value = ""; });
  $("uploadInput").addEventListener("change", function (e) { loadPhoto(e.target.files[0]); e.target.value = ""; });
  $("angleInput").addEventListener("change", function (e) { loadPhoto(e.target.files[0], true); e.target.value = ""; });
  $("rotateBtn").addEventListener("click", function () {
    state.rotation = (state.rotation + 90) % 360; drawPhoto();
  });
  $("cropBtn").addEventListener("click", function () {
    state.squareCrop = !state.squareCrop;
    $("cropBtn").setAttribute("aria-pressed", String(state.squareCrop));
    drawPhoto();
  });
  $("photoClear").addEventListener("click", function () {
    state.photo = null; state.photos = []; state.photoIndex = 0;
    state.vision = null; state.visionAttrs = []; state.selectedAttrs = [];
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
  $("ocrBtn").addEventListener("click", function () {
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
    if (!state.vision) {
      $("visionStatus").textContent = state.photos.length + " photo" +
        (state.photos.length > 1 ? "s" : "") + " ready — tap Identify with AI.";
      $("visionGuesses").innerHTML = ""; $("visionAttrs").innerHTML = "";
    }
  }

  var classifierPromise = null;
  function loadClassifier() {
    if (window.__fixamMockClassifier) return Promise.resolve(window.__fixamMockClassifier);
    if (classifierPromise) return classifierPromise;
    classifierPromise = (async function () {
      var tf = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2");
      if (tf.env) tf.env.allowLocalModels = false;
      var seen = {};
      return tf.pipeline(C.VISION_MODEL.task, C.VISION_MODEL.id, {
        dtype: C.VISION_MODEL.dtype, device: C.VISION_MODEL.device,
        progress_callback: function (p) {
          if (p && p.file && p.total) seen[p.file] = { loaded: p.loaded || 0, total: p.total };
          var loaded = 0, total = 0;
          Object.keys(seen).forEach(function (k) { loaded += seen[k].loaded; total += seen[k].total; });
          if (total > 0) {
            var pct = Math.min(100, Math.round(loaded / total * 100));
            $("visionProgress").style.width = pct + "%";
            $("visionStatus").textContent = "Downloading AI model… " + pct +
              "% (one time, then cached)";
          }
        }
      });
    })();
    classifierPromise.catch(function () { classifierPromise = null; });
    return classifierPromise;
  }
  function photoDataUrl(entry) {
    var img = entry.img, cv = document.createElement("canvas");
    var s = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
    cv.width = Math.max(1, Math.round(img.naturalWidth * s));
    cv.height = Math.max(1, Math.round(img.naturalHeight * s));
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.88);
  }
  function applyGuess(g) {
    if (!g) return;
    if (g.category) { state.category = g.category; renderPickers(); renderCompanion(); }
    if (g.device && !$("deviceInput").value.trim()) $("deviceInput").value = g.device;
    else if (g.device) $("deviceInput").value = g.device;
    toast("Using guess: " + g.label + ". Check it, then find guides.");
  }
  function renderVision() {
    var guesses = (state.vision || []).slice(0, 5);
    $("visionGuesses").innerHTML = guesses.length ?
      '<p class="field-label">Best guesses — tap to use</p>' + guesses.map(function (g, i) {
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
  async function runIdentify() {
    if (!state.photos.length) return;
    $("visionConsent").hidden = true;
    $("visionProgressWrap").hidden = false;
    $("visionProgress").style.width = "4%";
    $("visionStatus").textContent = "Loading AI model…";
    try {
      var classifier = await loadClassifier();
      try { localStorage.setItem("fixam-vision-consent", "1"); } catch (e) {}
      var catPrompts = C.VISION_LABELS.map(function (l) { return l.prompt; });
      var attrPrompts = C.ATTRIBUTE_LABELS.map(function (l) { return l.prompt; });
      var perPhoto = [], perPhotoAttr = [];
      for (var i = 0; i < state.photos.length; i++) {
        $("visionStatus").textContent = "Looking at photo " + (i + 1) + " of " +
          state.photos.length + "…";
        var url = photoDataUrl(state.photos[i]);
        perPhoto.push(await classifier(url, catPrompts));
        perPhotoAttr.push(await classifier(url, attrPrompts));
      }
      state.vision = C.mergeVisionResults(perPhoto, "category");
      state.visionAttrs = C.mergeVisionResults(perPhotoAttr, "attribute");
      state.selectedAttrs = C.pickAttributes(state.visionAttrs, 2)
        .map(function (a) { return a.query; });
      $("visionProgress").style.width = "100%";
      var top = state.vision[0];
      $("visionStatus").textContent = top ?
        "Top guess: " + top.label + " (" + Math.round(top.score * 100) +
        "%). Guesses, not certainty — tap the right one." : "No clear guess.";
      renderVision();
      if (top && top.score >= 0.3) {
        if (top.category) { state.category = top.category; renderPickers(); renderCompanion(); }
        if (top.device && !$("deviceInput").value.trim()) $("deviceInput").value = top.device;
      }
      toast("Identification done on this phone. Now find guides.");
    } catch (err) {
      $("visionStatus").textContent = "AI model couldn't load or run (network, storage or weak phone). " +
        "No wahala — OCR, reverse search and manual description still work fully.";
    } finally {
      setTimeout(function () { $("visionProgressWrap").hidden = true; }, 700);
    }
  }
  $("identifyBtn").addEventListener("click", function () {
    if (!state.photos.length) return;
    $("visionBox").hidden = false;
    var consented = false;
    try { consented = localStorage.getItem("fixam-vision-consent") === "1"; } catch (e) {}
    if (consented || window.__fixamMockClassifier) { runIdentify(); return; }
    $("visionConsentText").textContent = C.VISION_MODEL.note +
      " Model: CLIP ViT-B/32 (q8, WASM). Declining changes nothing else in FixAm.";
    $("visionConsent").hidden = false;
    $("visionBox").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("visionYes").addEventListener("click", runIdentify);
  $("visionNo").addEventListener("click", function () {
    $("visionConsent").hidden = true;
    $("visionStatus").textContent = "Skipped. Reverse search + description still get you Lens-level matching.";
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
  $("publicUrlInput").addEventListener("input", renderReverse);

  /* ---------- guide finder ---------- */
  function currentInput() {
    var top = state.vision && state.vision[0];
    return { device: $("deviceInput").value, category: state.category,
             symptom: state.symptom, details: $("detailsInput").value,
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
    $("similarList").innerHTML = C.similarQueries(input).map(queryCard).join("");
    $("queryList").innerHTML = C.buildQueries(input).map(function (q) {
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
  function fetchIFixit(input) {
    var q = C.ifixitQuery(input), box = $("ifixitBox");
    box.innerHTML = '<p class="muted">Searching iFixit for “' + esc(q) + '”…</p>';
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 9000);
    fetch("https://www.ifixit.com/api/2.0/search/" + encodeURIComponent(q) +
          "?filter=guide&limit=8", ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(timer);
        var results = (data && data.results || []).filter(function (g) { return g.url; });
        if (!results.length) {
          box.innerHTML = '<p class="muted">No iFixit guide matches “' + esc(q) +
            '” yet — the YouTube teardowns below are your best bet for no-name gadgets.</p>';
          return;
        }
        box.innerHTML = results.map(function (g) {
          var img = g.image && (g.image.thumbnail || g.image["140x105"]);
          return '<a class="guide-card" href="' + esc(g.url) + '" target="_blank" rel="noopener">' +
            (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : "") +
            "<span><h4>" + esc(g.title) + "</h4>" +
            (g.summary ? "<p>" + esc(g.summary) + "</p>" : "") +
            '<span class="badges">' +
            (g.difficulty ? '<span class="badge">' + I.icon("gauge", 12) + esc(g.difficulty) + "</span>" : "") +
            (g.time_required_max ? '<span class="badge">' + I.icon("clock", 12) + fmtTime(g.time_required_max) + "</span>" : "") +
            '<span class="badge teal">Real guide on iFixit</span></span></span></a>';
        }).join("");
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
    $("resultSub").textContent = (sym ? sym.label + " · " : "") +
      C.catById(input.category).label + " · guides by real people, linked not copied";
    renderSafety($("safetyBox"), input.category);
    renderQueries(input);
    $("results").hidden = false;
    if (!opts.skipFetch) fetchIFixit(input);
    renderCompanion();
    if (!opts.noScroll) $("results").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("findBtn").addEventListener("click", function () {
    var input = currentInput();
    if (!input.device.trim() && !input.symptom && !input.details.trim()) {
      toast("Tell me the device or pick a symptom first — even “torch, flickering” works.");
      return;
    }
    findGuides(input);
  });

  /* ---------- demo ---------- */
  $("demoBtn").addEventListener("click", function () {
    $("deviceInput").value = C.DEMO.device;
    $("detailsInput").value = C.DEMO.details;
    state.category = C.DEMO.category; state.symptom = C.DEMO.symptom;
    renderPickers(); showTab("find");
    findGuides(currentInput());
    toast(C.DEMO.label);
  });

  /* ---------- share pack ---------- */
  $("shareBtn").addEventListener("click", function () {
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
  $("saveBtn").addEventListener("click", function () {
    var input = state.lastInput || currentInput();
    var hist = loadHistory();
    hist.unshift({ device: input.device, category: input.category,
                   symptom: input.symptom, details: input.details, when: Date.now() });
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
  $("logInput").addEventListener("change", function (e) {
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
  $("reverseBtn").addEventListener("click", function () {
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
      renderPickers();
      findGuides(currentInput(), { noScroll: true });
      toast("Opened a shared FixAm search pack.");
    }
  }

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  window.__fixam = { state: state, findGuides: findGuides, currentInput: currentInput,
                     runIdentify: runIdentify, renderReverse: renderReverse,
                     renderSees: renderSees };
})();
