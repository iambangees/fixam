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
                squareCrop: false, lastInput: null, reverseLog: false };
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
  function loadPhoto(file) {
    if (!file) return;
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      state.photo = img; state.rotation = 0; state.squareCrop = false;
      $("cropBtn").setAttribute("aria-pressed", "false");
      drawPhoto(); toast("Photo added. Read the label, or just describe it below.");
    };
    img.onerror = function () { toast("That file didn't load as a photo. Try another."); };
    img.src = url;
  }
  $("cameraInput").addEventListener("change", function (e) { loadPhoto(e.target.files[0]); });
  $("uploadInput").addEventListener("change", function (e) { loadPhoto(e.target.files[0]); });
  $("rotateBtn").addEventListener("click", function () {
    state.rotation = (state.rotation + 90) % 360; drawPhoto();
  });
  $("cropBtn").addEventListener("click", function () {
    state.squareCrop = !state.squareCrop;
    $("cropBtn").setAttribute("aria-pressed", String(state.squareCrop));
    drawPhoto();
  });
  $("photoClear").addEventListener("click", function () {
    state.photo = null;
    $("photoCanvas").hidden = true; $("photoEmpty").hidden = false;
    $("photoTools").hidden = true; $("ocrBox").hidden = true;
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
      document.querySelectorAll("[data-ocr]").forEach(function (b) {
        b.addEventListener("click", function () {
          var cur = $("deviceInput").value.trim();
          $("deviceInput").value = cur ? cur + " " + b.dataset.ocr : b.dataset.ocr;
          toast("Added “" + b.dataset.ocr + "” to device name.");
        });
      });
    }).catch(function () {
      $("ocrStatus").textContent = "Text reader couldn't load (network?). Type the model from the label yourself — searches work the same.";
    });
  });

  /* ---------- guide finder ---------- */
  function currentInput() {
    return { device: $("deviceInput").value, category: state.category,
             symptom: state.symptom, details: $("detailsInput").value };
  }
  var SOURCE_ICON = { YouTube: "play", iFixit: "book", Web: "globe",
                      Manuals: "note", Parts: "cart" };

  function renderQueries(input) {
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
  window.__fixam = { state: state, findGuides: findGuides, currentInput: currentInput };
})();
