/* FixAm core logic — pure, testable in Node and browser.
   Honesty rule: this file builds SEARCHES and general educational
   checklists only. It never invents device-specific instructions;
   real guides live at the linked sources. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FixAmCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var CATEGORIES = [
    { id: "torch", label: "Torch / light", icon: "torch", keywords: "LED flashlight torch",
      safety: ["battery", "electrical"],
      tools: ["Small Phillips screwdriver", "Plastic pry tool / old bank card", "Tweezers", "Multimeter (if you have one)", "Electrical tape"] },
    { id: "phone", label: "Phone", icon: "phone", keywords: "smartphone",
      safety: ["battery", "screen"],
      tools: ["Pentalobe / Phillips screwdriver set", "Suction cup", "Plastic pry picks", "Heat pad or hair dryer (low)", "Tweezers"] },
    { id: "fan", label: "Fan", icon: "fan", keywords: "electric fan",
      safety: ["electrical", "moving"],
      tools: ["Phillips screwdriver", "Pliers", "Multimeter", "Lubricating oil", "Cleaning brush"] },
    { id: "generator", label: "Generator", icon: "generator", keywords: "generator",
      safety: ["fuel", "electrical", "hot"],
      tools: ["Socket / spanner set", "Spark plug wrench", "Screwdrivers", "Multimeter", "Fuel-safe container"] },
    { id: "remote", label: "Remote control", icon: "remote", keywords: "remote control",
      safety: ["battery"],
      tools: ["Small flat screwdriver", "Plastic pry tool", "Cotton buds", "Isopropyl alcohol or methylated spirit"] },
    { id: "earbuds", label: "Earbuds / headphones", icon: "earbuds", keywords: "wireless earbuds",
      safety: ["battery"],
      tools: ["Plastic pry tool", "Heat pad (low)", "Tweezers", "Cotton buds"] },
    { id: "laptop", label: "Laptop", icon: "laptop", keywords: "laptop",
      safety: ["battery", "electrical"],
      tools: ["Precision screwdriver set", "Plastic pry picks", "Anti-static care (touch metal first)", "Small container for screws"] },
    { id: "appliance", label: "Home appliance", icon: "appliance", keywords: "home appliance",
      safety: ["electrical", "water"],
      tools: ["Screwdriver set", "Pliers", "Multimeter", "Torch for inspection"] },
    { id: "toy", label: "Toy / gadget", icon: "toy", keywords: "electronic toy gadget",
      safety: ["battery"],
      tools: ["Small screwdriver set", "Plastic pry tool", "Tweezers"] },
    { id: "other", label: "Something else", icon: "wrench", keywords: "",
      safety: ["electrical"],
      tools: ["Screwdriver set", "Plastic pry tool", "Tweezers", "Small container for screws"] }
  ];

  /* Symptom library (26 Dec rotation): 16 symptoms in 4 groups, each
     with a Pidgin label and tap-to-add detail chips. Labels can be
     Pidgin; search phrases stay English because the guides are —
     the UI says so plainly. Detail chips are search terms the user
     confirms by tapping, never assumptions FixAm makes. */
  var SYMPTOM_GROUPS = [
    { id: "power", label: "Power & battery", pidgin: "Power matter" },
    { id: "behaviour", label: "What it's doing", pidgin: "Wetin e dey do" },
    { id: "body", label: "Body & opening", pidgin: "Body / to open am" },
    { id: "learn", label: "Learn", pidgin: "Make I sabi am" }
  ];
  function det(label, pidgin, query) { return { label: label, pidgin: pidgin, query: query }; }
  var SYMPTOMS = [
    { id: "dead", group: "power", icon: "power", label: "Won't turn on", pidgin: "E no dey on",
      phrases: ["not turning on", "won't power on fix"],
      details: [det("No light at all", "No light at all", "no power no light"),
        det("Worked yesterday, dead today", "E work yesterday", "suddenly stopped working"),
        det("Only works plugged in", "Na only plug e dey work", "only works when plugged in"),
        det("Dead after charging", "E die after charging", "dead after charging")] },
    { id: "charging", group: "power", icon: "bolt", label: "Not charging", pidgin: "E no dey charge",
      phrases: ["not charging fix", "charging port repair"],
      details: [det("Cable must bend to charge", "Cable must bend first", "charging port loose"),
        det("Charges very slowly", "E dey charge slow-slow", "charging very slow"),
        det("Charging light not showing", "Charging light no show", "charging indicator not working"),
        det("Port looks damaged", "Port don spoil", "charging port damaged")] },
    { id: "battery", group: "power", icon: "battery", label: "Battery problem", pidgin: "Battery wahala",
      phrases: ["battery replacement", "battery not lasting fix"],
      details: [det("Battery drains fast", "Battery dey finish quick", "battery draining fast"),
        det("Battery swollen", "Battery don swell", "swollen battery"),
        det("Battery contacts corroded", "Battery side don rust", "corroded battery contacts"),
        det("Wrong / old batteries inside", "Old battery dey inside", "battery replacement size")] },
    { id: "weak", group: "power", icon: "gauge", label: "Weak / dim / slow", pidgin: "E no strong again",
      phrases: ["weak output fix", "dim light low power repair"],
      details: [det("Light is dim", "Light no bright", "dim light"),
        det("Motor turns slowly", "Motor dey turn slow", "motor running slow"),
        det("Weak after some minutes", "E weak after small time", "loses power after minutes"),
        det("Needs new batteries?", "Battery don weak?", "weak battery symptoms")] },
    { id: "overheating", group: "power", icon: "thermo", label: "Overheating", pidgin: "E dey hot well-well",
      phrases: ["overheating fix", "getting hot repair"],
      details: [det("Too hot to hold", "E hot, hand no fit hold", "overheating hot to touch"),
        det("Cuts off when hot", "E dey off when e hot", "thermal shutdown overheating"),
        det("Hot while charging", "E dey hot for charging", "hot while charging")] },
    { id: "flicker", group: "behaviour", icon: "sparkle", label: "Flickering / shaking", pidgin: "E dey blink / shake",
      phrases: ["flickering fix", "loose connection flickering"],
      details: [det("Flickers when shaken", "E blink when I shake am", "flickers when shaken loose connection"),
        det("Works when I tap it", "E work when I knock am", "works when tapped loose contact"),
        det("Light shakes / vibrates", "E dey vibrate", "vibrating shaking fix"),
        det("On and off by itself", "E dey on-off by imself", "turns on and off by itself")] },
    { id: "noise", group: "behaviour", icon: "volume", label: "Strange noise", pidgin: "E dey make noise",
      phrases: ["making noise fix", "rattling noise repair"],
      details: [det("Rattling inside", "Something dey rattle inside", "rattling noise inside"),
        det("Grinding / scraping", "E dey grind", "grinding noise"),
        det("Buzzing / humming", "E dey buzz", "buzzing humming noise"),
        det("Clicking but not starting", "E dey click, e no start", "clicking not starting")] },
    { id: "sound", group: "behaviour", icon: "mute", label: "No sound / bad sound", pidgin: "Sound no come out",
      phrases: ["no sound fix", "speaker not working repair"],
      details: [det("One side silent", "One side no dey talk", "one side no sound"),
        det("Sound crackles", "Sound dey crack", "crackling sound"),
        det("Very low volume", "Volume too low", "low volume speaker")] },
    { id: "display", group: "behaviour", icon: "display", label: "Screen / display problem", pidgin: "Screen no show",
      phrases: ["screen not working fix", "display repair"],
      details: [det("Cracked screen", "Screen don crack", "cracked screen replacement"),
        det("Blank but device on", "Screen blank, device on", "blank screen device on"),
        det("Lines / spots on screen", "Line dey for screen", "lines on screen"),
        det("Touch not responding", "Touch no dey answer", "touchscreen not responding")] },
    { id: "button", group: "behaviour", icon: "target", label: "Button / switch faulty", pidgin: "Button no dey work",
      phrases: ["button not working fix", "switch repair"],
      details: [det("Button stuck in", "Button don sink", "button stuck"),
        det("Must press hard", "I must press am strong", "button hard to press"),
        det("Switch loose / wobbly", "Switch dey shake", "loose switch"),
        det("Some buttons dead", "Some button don die", "some buttons not working")] },
    { id: "smell", group: "behaviour", icon: "wind", label: "Burning smell / smoke", pidgin: "E dey smell burn",
      phrases: ["burning smell fix", "smoke repair stop using"],
      details: [det("Smells like burning plastic", "E smell like burn plastic", "burning plastic smell"),
        det("Saw smoke", "I see smoke", "smoke coming out"),
        det("Sparks seen", "Spark come out", "sparking fix")] },
    { id: "wontopen", group: "body", icon: "layers", label: "Won't open / disassemble", pidgin: "E no gree open",
      phrases: ["how to open disassembly", "teardown open casing"],
      details: [det("Screws out, still shut", "Screw don comot, e still lock", "screws removed casing won't open"),
        det("No screws visible", "I no see any screw", "no visible screws hidden clips"),
        det("Seam won't budge", "Body no gree separate", "casing seam won't separate clips"),
        det("Afraid of breaking clips", "I no wan break the clip", "open without breaking clips")] },
    { id: "broken", group: "body", icon: "crack", label: "Broken part", pidgin: "Something don break",
      phrases: ["broken part replacement", "repair broken"],
      details: [det("Cracked casing", "Body don crack", "cracked casing repair"),
        det("Snapped / snapped off", "E don cut comot", "snapped part repair"),
        det("Missing a part", "One part don loss", "missing part replacement"),
        det("Cable cut / frayed", "Wire don cut", "frayed cable repair")] },
    { id: "stuck", group: "body", icon: "lock", label: "Jammed / stuck part", pidgin: "E don jam",
      phrases: ["jammed stuck fix", "stuck part repair"],
      details: [det("Won't turn / rotate", "E no dey turn", "won't rotate stuck"),
        det("Cap / cover stuck", "Cover don lock", "stuck cap cover"),
        det("Tray / door won't open", "Door no gree open", "door tray stuck")] },
    { id: "water", group: "body", icon: "drop", label: "Water damage", pidgin: "Water enter am",
      phrases: ["water damage repair", "dropped in water fix"],
      details: [det("Dropped in water", "E fall for water", "dropped in water"),
        det("Rain soaked it", "Rain beat am", "rain water damage"),
        det("Rust / corrosion inside", "Rust dey inside", "corrosion rust repair")] },
    { id: "learn", group: "learn", icon: "book", label: "Just want to learn how it works", pidgin: "I wan sabi how e work",
      phrases: ["teardown how it works", "inside explained"],
      details: [det("See inside safely", "Make I see inside", "teardown inside tour"),
        det("Name the parts", "Wetin be the parts", "parts explained diagram")] }
  ];

  var SAFETY = {
    battery: { title: "Battery safety", text: "If a lithium battery is swollen, hot, hissing or smells sweet/chemical, stop — do not puncture or squeeze it. Keep it away from heat and dispose of it at a proper e-waste point." },
    electrical: { title: "Electrical safety", text: "Unplug from mains / NEPA supply and remove batteries before opening. Capacitors in some devices can hold charge after unplugging — avoid touching bare board contacts." },
    water: { title: "Water + electricity", text: "Never open or plug in a wet device. Dry it fully first; water and mains power together can kill." },
    fuel: { title: "Fuel & fumes", text: "Work outdoors, engine cold, no flames or sparks nearby. Never run a generator indoors — carbon monoxide is invisible and deadly." },
    hot: { title: "Hot surfaces", text: "Let engines and heating parts cool completely before touching." },
    moving: { title: "Moving parts", text: "Unplug before reaching near blades or belts; they can start without warning when power returns." },
    screen: { title: "Cracked glass", text: "Tape over cracked glass before prying so shards stay together, and mind your fingers on sharp edges." }
  };

  function catById(id) {
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === id) return CATEGORIES[i];
    return CATEGORIES[CATEGORIES.length - 1];
  }
  function symById(id) {
    for (var i = 0; i < SYMPTOMS.length; i++) if (SYMPTOMS[i].id === id) return SYMPTOMS[i];
    return null;
  }
  function symptomLabel(sym, lang) {
    if (!sym) return "";
    return lang === "pidgin" && sym.pidgin ? sym.pidgin : sym.label;
  }
  function symptomsByGroup() {
    return SYMPTOM_GROUPS.map(function (g) {
      return { id: g.id, label: g.label, pidgin: g.pidgin,
               symptoms: SYMPTOMS.filter(function (s) { return s.group === g.id; }) };
    }).filter(function (g) { return g.symptoms.length; });
  }
  /* Tapped detail chips -> clean, deduped search terms (max 4, so a
     search never turns into soup). Only terms from the chosen
     symptom's own detail list are accepted. */
  function detailTerms(symptomId, queries) {
    var sym = symById(symptomId);
    if (!sym || !queries) return [];
    var allowed = {};
    (sym.details || []).forEach(function (d) { allowed[d.query] = 1; });
    var seen = {}, out = [];
    queries.forEach(function (q) {
      q = clean(q);
      if (q && allowed[q] && !seen[q] && out.length < 4) { seen[q] = 1; out.push(q); }
    });
    return out;
  }

  function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  /* The device phrase used in searches: user's own name/model wins,
     category keywords fill the gap. Never invented model numbers. */
  function devicePhrase(input) {
    var name = clean(input.device);
    var cat = catById(input.category);
    if (name) return name;
    return cat.keywords || "device";
  }

  function enc(q) { return encodeURIComponent(q); }

  /* Ranked guide searches. Every entry is a SEARCH link (labelled as
     such in the UI) except live iFixit results fetched separately. */
  function buildQueries(input) {
    input = input || {};
    var dev = devicePhrase(input);
    if (!clean(input.device) && input.visionDevice) dev = clean(input.visionDevice);
    var attrText = (input.attributes || []).slice(0, 2).join(" ");
    var sym = symById(input.symptom);
    var tapped = detailTerms(input.symptom, input.detailTerms);
    var extra = clean([clean(input.details)].concat(tapped).join(" "));
    var symPhrase = sym ? sym.phrases[0] : "";
    var main = clean(dev + " " + symPhrase + (extra ? " " + extra : ""));
    var out = [];
    function add(source, label, query, url, why, kind) {
      out.push({ source: source, label: label, query: query, url: url, why: why, kind: kind || "search" });
    }
    add("YouTube", "Watch a fix for this exact problem",
      main, "https://www.youtube.com/results?search_query=" + enc(main),
      "Video walkthroughs of the same fault — best first stop for most repairs.");
    add("YouTube", "Teardown: see inside before you open yours",
      clean(dev + " " + attrText + " teardown disassembly"),
      "https://www.youtube.com/results?search_query=" + enc(clean(dev + " " + attrText + " teardown disassembly")),
      "Shows hidden screws, clips and cable layout so you don't break anything opening it.");
    if (input.symptom === "wontopen" || !sym) {
      add("YouTube", "How to open it without breaking the casing",
        dev + " how to open casing clips",
        "https://www.youtube.com/results?search_query=" + enc(dev + " how to open casing clips"),
        "Plastic clips and glued seams need technique, not force.");
    }
    if (sym && sym.phrases[1]) {
      add("YouTube", "Second angle on the symptom",
        clean(dev + " " + sym.phrases[1]),
        "https://www.youtube.com/results?search_query=" + enc(clean(dev + " " + sym.phrases[1])),
        "Different wording finds different creators — one of them may have your exact model.");
    }
    add("iFixit", "iFixit repair guides search",
      dev, "https://www.ifixit.com/Search?query=" + enc(dev),
      "Step-by-step photo guides with difficulty and time estimates, where they exist.");
    add("Web", "Google: repair guides & forum answers",
      main + " repair guide",
      "https://www.google.com/search?q=" + enc(main + " repair guide"),
      "Forums and blogs — someone has usually hit this exact fault before.");
    add("Web", "DuckDuckGo: same search, no tracking",
      main + " repair",
      "https://duckduckgo.com/?q=" + enc(main + " repair"),
      "Alternative results if Google's first page misses.");
    add("Manuals", "ManualsLib: user / service manual",
      dev, "https://www.manualslib.com/search/?q=" + enc(dev),
      "Official manuals sometimes include exploded diagrams and part numbers.");
    add("Web", "Manufacturer support search",
      dev + " support manual",
      "https://www.google.com/search?q=" + enc(dev + " official support manual pdf"),
      "The maker's own docs and warranty info, if the brand has a web presence.");
    add("Parts", "Spare parts on Jumia",
      dev + " spare part",
      "https://www.jumia.com.ng/catalog/?q=" + enc(dev + " spare part"),
      "Check part price/availability in Nigeria before you commit to the repair.");
    add("Parts", "Spare parts on AliExpress",
      dev + " replacement part",
      "https://www.aliexpress.com/wholesale?SearchText=" + enc(dev + " replacement part"),
      "Cheaper parts for no-name/Temu gadgets, slower delivery.");
    return out;
  }

  /* Short query for the live iFixit API: device words only, symptom
     words dilute their guide matching. */
  function ifixitQuery(input) {
    var dev = devicePhrase(input || {});
    return dev.split(" ").slice(0, 5).join(" ");
  }


  /* ---------- guide ranking (23 Dec rotation Day 1) ----------
     Rank live iFixit results by how well they match THIS symptom +
     device, dedupe repeats. Only fields the source states are used
     (title/summary/category/difficulty/time) — nothing invented.
     Match reasons are shown so ranking is explainable, not magic. */
  var SYMPTOM_TERMS = {
    dead: ["not turning on","won't turn on","wont turn on","no power","dead","power"],
    flicker: ["flicker","loose connection","corroded","contacts","intermittent"],
    wontopen: ["teardown","disassembly","opening","open","casing"],
    broken: ["broken","replacement","replace","cracked"],
    battery: ["battery","corroded","contacts","holder"],
    charging: ["charging","charge port","usb","connector"],
    noise: ["noise","rattling","fan","bearing"],
    water: ["water","liquid","corrosion","drying"],
    button: ["button","switch","keypad"],
    weak: ["dim","weak","low power","brightness"],
    overheating: ["overheating","hot","thermal","cooling"],
    smell: ["burning","smoke","burnt","spark"],
    display: ["screen","display","lcd","touchscreen"],
    sound: ["speaker","no sound","audio","volume"],
    stuck: ["stuck","jammed","seized"],
    learn: ["teardown","how it works","inside","assembly"]
  };
  var DIFF_RANK = { "very easy":0, "easy":1, "moderate":2, "difficult":3, "very difficult":4 };
  function normKey(u){ return String(u||"").toLowerCase().replace(/[?#].*$/,"").replace(/\/$/,""); }
  function rankGuides(results, input, sort) {
    input = input || {};
    var seenUrl={}, seenTitle={}, out=[];
    var terms = (SYMPTOM_TERMS[input.symptom]||[]).slice()
      .concat(detailTerms(input.symptom, input.detailTerms));
    var devTokens = devicePhrase(input).toLowerCase().split(/[^a-z0-9]+/)
      .filter(function(t){ return t.length>2 && ["the","and","for"].indexOf(t)<0; });
    (results||[]).forEach(function(g, idx){
      if (!g || !g.url || !g.title) return;
      var uk=normKey(g.url), tk=clean(g.title).toLowerCase();
      if (seenUrl[uk] || seenTitle[tk]) return;
      seenUrl[uk]=1; seenTitle[tk]=1;
      var title=g.title.toLowerCase(),
          body=((g.summary||"")+" "+(g.category||"")+" "+(g.subject||"")).toLowerCase(),
          score=0, reasons=[];
      terms.forEach(function(t){
        if (title.indexOf(t)>=0){ score+=6; if(reasons.length<3) reasons.push(t); }
        else if (body.indexOf(t)>=0){ score+=3; if(reasons.length<3) reasons.push(t); }
      });
      var devHits=0;
      devTokens.forEach(function(t){
        if (title.indexOf(t)>=0){ score+=2; devHits++; }
        else if (body.indexOf(t)>=0) score+=1;
      });
      if (devHits && reasons.length<3) reasons.push("your device");
      var diff = DIFF_RANK[String(g.difficulty||"").toLowerCase()];
      if (diff===0||diff===1) score+=1; else if (diff>=3) score-=1;
      if (g.summary) score+=0.5;
      if (g.time_required_max) score+=0.5;
      out.push({ guide:g, score:score, reasons:reasons, idx:idx,
                 diffRank:(diff===undefined?99:diff),
                 timeMax:(g.time_required_max||Infinity) });
    });
    out.sort(function(a,b){
      if (sort==="easiest") return a.diffRank-b.diffRank || b.score-a.score || a.idx-b.idx;
      if (sort==="quickest") return a.timeMax-b.timeMax || b.score-a.score || a.idx-b.idx;
      return b.score-a.score || a.idx-b.idx;
    });
    return out;
  }
  /* Dedupe search cards that would open the same place twice. */
  function dedupeQueries(list){
    var seen={}, out=[];
    (list||[]).forEach(function(q){
      var k=String((q && q.url)||"").toLowerCase().replace(/\/$/,""); /* keep query: searches differ by it */
      if (!k || seen[k]) return; seen[k]=1; out.push(q);
    });
    return out;
  }

  /* OCR cleanup: pull likely model/brand tokens out of raw label text.
     Model-like = contains a digit, or is a capitalised word 3+ chars. */
  function ocrCandidates(raw) {
    var text = String(raw || "");
    var tokens = text.split(/[^A-Za-z0-9\-]+/).filter(Boolean);
    var seen = {}, models = [], words = [];
    tokens.forEach(function (t) {
      var key = t.toLowerCase();
      if (seen[key]) return; seen[key] = 1;
      if (/\d/.test(t) && t.length >= 3 && /[A-Za-z]/.test(t)) models.push(t);
      else if (/^\d{4,}$/.test(t)) models.push(t);
      else if (/^[A-Z][a-z]{2,}$/.test(t) || /^[A-Z]{3,}$/.test(t)) words.push(t);
    });
    return { models: models.slice(0, 6), words: words.slice(0, 8),
             cleaned: clean(text.replace(/[|_~^`]/g, " ")) };
  }

  function safetyFor(categoryId) {
    return catById(categoryId).safety.map(function (k) {
      return { id: k, title: SAFETY[k].title, text: SAFETY[k].text };
    });
  }
  function toolsFor(categoryId) { return catById(categoryId).tools.slice(); }

  /* General educational content — true of most consumer gadgets,
     labelled general in the UI, never presented as device-specific. */
  var HIDDEN_FASTENERS = [
    { title: "Screws under stickers & labels", text: "Manufacturers hide screws under rating labels, rubber feet and warranty stickers. Feel for a soft dip under the label, or lift a corner gently." },
    { title: "Plastic snap clips", text: "Many cheap gadgets (and 3D-printed-style shells) are held by clips along the seam, not screws. Work a plastic pry tool or old bank card slowly around the seam, releasing one clip at a time. A little warmth from a hair dryer on low softens stubborn plastic." },
    { title: "Glued seams", text: "If the seam won't budge anywhere, it may be glued or ultrasonically welded. Gentle heat + slow prying sometimes works; welded shells may need careful cutting along the seam — decide if the repair is worth it first." },
    { title: "Twist-lock & threaded parts", text: "Torch heads, lens rings and battery caps often unscrew. Try gentle anti-clockwise twist on round parts before prying." },
    { title: "Screws inside battery compartments", text: "Remove batteries and look inside the compartment — a common hiding place, along with under the battery itself." },
    { title: "Force is the last resort", text: "If it needs real force, you've missed a fastener. Stop, re-check seams and labels, and search a teardown video for your model." }
  ];

  function checklistFor(input) {
    var cat = catById((input || {}).category);
    var steps = [
      "Photograph the device from all sides (your reassembly map)",
      "Power off, unplug, remove batteries if removable",
      "Lay out tools and a small container for screws",
      "Watch/read one full guide before touching a screw",
      "Open slowly — note every clip, cable and screw position in the photo log",
      "Photograph each layer before disconnecting anything",
      "Fix/replace the faulty part, keeping screws grouped by step",
      "Test before fully closing the casing",
      "Reassemble in reverse using your photo log",
      "Final test, then log the result in repair history"
    ];
    if (cat.id === "generator") steps.splice(1, 0, "Engine cold, outdoors, fuel tap off");
    if (cat.id === "phone" || cat.id === "laptop") steps.splice(1, 0, "Back up your data if the device still powers on");
    return steps;
  }

  var DEMO = {
    device: "LED hand torch", category: "torch", symptom: "flicker",
    details: "shaking flickering light, screws removed but casing won't open",
    label: "Demo: the Temu torch case — flickering/shaking, two screws out, shell still shut."
  };

  function encodePack(input) {
    var p = { d: clean(input.device), c: input.category, s: input.symptom, x: clean(input.details),
              t: detailTerms(input.symptom, input.detailTerms) };
    return btoa(unescape(encodeURIComponent(JSON.stringify(p))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePack(str) {
    try {
      var b64 = String(str).replace(/-/g, "+").replace(/_/g, "/");
      var p = JSON.parse(decodeURIComponent(escape(atob(b64))));
      return { device: p.d || "", category: p.c || "other", symptom: p.s || "", details: p.x || "",
               detailTerms: detailTerms(p.s || "", p.t) };
    } catch (e) { return null; }
  }

  /* ---------- image intelligence (pure logic) ----------
     v3 instant-first (owner feedback 2026-12-21: nobody should wait
     on a model download to get a tutorial). Guides NEVER wait for AI.
     Smart ID = tiny MobileNetV2 classifier running in the background
     (model file 3.5 MB; ~6 MB compressed transfer incl. runtime,
     verified 2026-12-21, cached after). Deep identify = optional
     154 MB CLIP upgrade, only when the user taps it.
     Honest limit: neither is Google Lens. Lens matches against
     Google's web-scale image index; FixAm guesses what the object is
     on-device, then hands your photo (only when you tap) to the real
     Lens/Bing/Yandex/TinEye indexes. */
  var QUICK_MODEL = {
    id: "onnx-community/mobilenet_v2_1.0_224-ONNX",
    task: "image-classification",
    dtype: "q8", device: "wasm",
    modelMB: 3.5, downloadMB: 6,
    note: "Smart ID: ~6 MB one-time download (3.5 MB model + runtime), cached after. Runs in the background — guides never wait for it. Your photo is analysed on this phone and never uploaded by FixAm."
  };
  var DEEP_MODEL = {
    id: "Xenova/clip-vit-base-patch32",
    task: "zero-shot-image-classification",
    dtype: "q8", device: "wasm",
    downloadMB: 154,
    note: "Optional deep identify: one-time ~154 MB download, cached in your browser after that. Wi-Fi recommended; weak phones may be slow. Guides work fully without it. Your photo is analysed on this phone and never uploaded by FixAm."
  };
  var VISION_MODEL = DEEP_MODEL; /* back-compat alias */

  /* Auto-run Smart ID in the background unless the user opted out,
     Data Saver is on, or the connection reports 2G-class speed.
     Guides show immediately either way. */
  function shouldAutoIdentify(conn, optedOut) {
    if (optedOut) return false;
    if (conn) {
      if (conn.saveData) return false;
      var t = String(conn.effectiveType || "").toLowerCase();
      if (t === "slow-2g" || t === "2g") return false;
    }
    return true;
  }

  /* ImageNet (1000-class) labels -> FixAm guesses. MobileNet has no
     flashlight class; spotlight/table lamp/torch are its nearest
     light classes, labelled as guesses in the UI. Unmapped labels
     (animals, food, scenery) are dropped, never forced. */
  var IMAGENET_MAP = [
    { match: "spotlight", id: "torch", label: "Torch / spotlight light", category: "torch", device: "LED hand torch flashlight" },
    { match: "table lamp", id: "torch", label: "Lamp / light", category: "torch", device: "LED lamp light" },
    { match: "lampshade", id: "torch", label: "Lamp / light", category: "torch", device: "LED lamp light" },
    { match: "torch", id: "torch", label: "Torch / light", category: "torch", device: "LED hand torch flashlight" },
    { match: "cellular telephone", id: "phone", label: "Smartphone", category: "phone", device: "smartphone" },
    { match: "dial telephone", id: "phone", label: "Telephone", category: "phone", device: "telephone" },
    { match: "hand-held computer", id: "phone", label: "Phone / handheld", category: "phone", device: "smartphone" },
    { match: "ipod", id: "earbuds", label: "Music player / earbuds", category: "earbuds", device: "wireless earbuds" },
    { match: "laptop", id: "laptop", label: "Laptop", category: "laptop", device: "laptop" },
    { match: "notebook, notebook computer", id: "laptop", label: "Laptop", category: "laptop", device: "laptop" },
    { match: "desktop computer", id: "laptop", label: "Computer", category: "laptop", device: "desktop computer" },
    { match: "monitor", id: "tv", label: "Monitor / TV screen", category: "appliance", device: "television TV monitor" },
    { match: "television", id: "tv", label: "Television", category: "appliance", device: "television TV" },
    { match: "screen, crt screen", id: "tv", label: "Screen / TV", category: "appliance", device: "television TV" },
    { match: "remote control", id: "remote", label: "Remote control", category: "remote", device: "remote control" },
    { match: "electric fan", id: "fan", label: "Electric fan", category: "fan", device: "electric fan" },
    { match: "hand blower", id: "fan", label: "Hair dryer / blower", category: "appliance", device: "hair dryer" },
    { match: "space heater", id: "heater", label: "Heater", category: "appliance", device: "electric heater" },
    { match: "microwave", id: "microwave", label: "Microwave oven", category: "appliance", device: "microwave oven" },
    { match: "refrigerator", id: "fridge", label: "Fridge / freezer", category: "appliance", device: "refrigerator fridge" },
    { match: "washer, automatic washer", id: "washer", label: "Washing machine", category: "appliance", device: "washing machine" },
    { match: "dishwasher", id: "dishwasher", label: "Dishwasher", category: "appliance", device: "dishwasher" },
    { match: "vacuum", id: "vacuum", label: "Vacuum cleaner", category: "appliance", device: "vacuum cleaner" },
    { match: "iron, smoothing iron", id: "iron", label: "Electric iron", category: "appliance", device: "electric iron" },
    { match: "toaster", id: "toaster", label: "Toaster", category: "appliance", device: "toaster" },
    { match: "stove", id: "stove", label: "Stove / cooker", category: "appliance", device: "stove cooker" },
    { match: "coffeepot", id: "kettle", label: "Kettle / coffee maker", category: "appliance", device: "electric kettle" },
    { match: "espresso maker", id: "kettle", label: "Coffee maker", category: "appliance", device: "coffee maker" },
    { match: "loudspeaker", id: "speaker", label: "Speaker", category: "toy", device: "bluetooth speaker" },
    { match: "microphone", id: "mic", label: "Microphone", category: "toy", device: "microphone" },
    { match: "cassette player", id: "player", label: "Cassette / music player", category: "toy", device: "cassette player" },
    { match: "tape player", id: "player", label: "Tape player", category: "toy", device: "tape player" },
    { match: "cd player", id: "player", label: "CD player", category: "toy", device: "CD player" },
    { match: "radio, wireless", id: "radio", label: "Radio", category: "toy", device: "radio" },
    { match: "joystick", id: "controller", label: "Game controller", category: "toy", device: "game controller" },
    { match: "digital watch", id: "watch", label: "Watch / smartwatch", category: "toy", device: "watch" },
    { match: "stopwatch", id: "watch", label: "Watch / timer", category: "toy", device: "watch" },
    { match: "wall clock", id: "clock", label: "Wall clock", category: "other", device: "wall clock" },
    { match: "analog clock", id: "clock", label: "Clock", category: "other", device: "clock" },
    { match: "reflex camera", id: "camera", label: "Camera", category: "toy", device: "camera" },
    { match: "polaroid camera", id: "camera", label: "Camera", category: "toy", device: "camera" },
    { match: "printer", id: "printer", label: "Printer", category: "laptop", device: "printer" },
    { match: "photocopier", id: "printer", label: "Photocopier / printer", category: "appliance", device: "photocopier printer" },
    { match: "projector", id: "projector", label: "Projector", category: "appliance", device: "projector" },
    { match: "modem", id: "modem", label: "Modem / router", category: "toy", device: "modem router" },
    { match: "computer keyboard", id: "keyboard", label: "Keyboard", category: "laptop", device: "computer keyboard" },
    { match: "mouse, computer mouse", id: "mouse", label: "Computer mouse", category: "laptop", device: "computer mouse" },
    { match: "typewriter keyboard", id: "keyboard", label: "Keyboard / typewriter", category: "other", device: "typewriter keyboard" },
    { match: "sewing machine", id: "sewing", label: "Sewing machine", category: "appliance", device: "sewing machine" },
    { match: "power drill", id: "tool", label: "Power drill / tool", category: "other", device: "power drill" },
    { match: "chain saw", id: "tool", label: "Chainsaw / power tool", category: "other", device: "chainsaw" },
    { match: "lawn mower", id: "tool", label: "Lawn mower", category: "other", device: "lawn mower" },
    { match: "screwdriver", id: "tool", label: "Screwdriver / tool", category: "other", device: "screwdriver tool" },
    { match: "mountain bike", id: "bicycle", label: "Bicycle", category: "other", device: "bicycle" },
    { match: "bicycle-built-for-two", id: "bicycle", label: "Bicycle", category: "other", device: "bicycle" },
    { match: "running shoe", id: "shoe", label: "Shoe / sneaker", category: "other", device: "shoe sneaker" },
    { match: "backpack", id: "bag", label: "Bag / backpack", category: "other", device: "bag backpack" },
    { match: "purse", id: "bag", label: "Bag / purse", category: "other", device: "bag purse" },
    { match: "teddy", id: "toy", label: "Toy", category: "toy", device: "electronic toy" },
    { match: "folding chair", id: "furniture", label: "Chair / furniture", category: "other", device: "chair furniture" },
    { match: "rocking chair", id: "furniture", label: "Chair / furniture", category: "other", device: "chair furniture" },
    { match: "barber chair", id: "furniture", label: "Chair / furniture", category: "other", device: "chair furniture" }
  ];

  function mapImageNetLabel(label) {
    var norm = String(label || "").toLowerCase().trim();
    if (!norm) return null;
    for (var i = 0; i < IMAGENET_MAP.length; i++) {
      if (norm === IMAGENET_MAP[i].match ||
          norm.indexOf(IMAGENET_MAP[i].match + ",") === 0 ||
          norm.indexOf(IMAGENET_MAP[i].match) >= 0) return IMAGENET_MAP[i];
    }
    return null;
  }

  /* Quick-classifier outputs (per photo: [{label, score}]) -> FixAm
     guesses, averaged across angles like the deep path. */
  function mapQuickResults(perPhoto) {
    var agg = {}, n = Math.max(1, (perPhoto || []).length);
    (perPhoto || []).forEach(function (results) {
      (results || []).forEach(function (r) {
        var meta = mapImageNetLabel(r.label);
        if (!meta || typeof r.score !== "number") return;
        if (!agg[meta.id]) agg[meta.id] = { meta: meta, total: 0, best: 0, raw: r.label };
        agg[meta.id].total += r.score;
        if (r.score > agg[meta.id].best) { agg[meta.id].best = r.score; agg[meta.id].raw = r.label; }
      });
    });
    return Object.keys(agg).map(function (id) {
      var a = agg[id];
      return { id: id, label: a.meta.label, category: a.meta.category,
               device: a.meta.device, raw: a.raw,
               score: a.total / n, best: a.best };
    }).sort(function (x, y) { return y.score - x.score; });
  }

  /* prompt = what CLIP scores; label = what the user sees;
     category = FixAm category it maps to; device = search phrase. */
  var VISION_LABELS = [
    { id: "torch", label: "LED torch / flashlight", prompt: "a photo of an LED flashlight torch", category: "torch", device: "LED hand torch flashlight" },
    { id: "phone", label: "Smartphone", prompt: "a photo of a smartphone", category: "phone", device: "smartphone" },
    { id: "earbuds", label: "Wireless earbuds + case", prompt: "a photo of wireless earbuds in a charging case", category: "earbuds", device: "wireless earbuds" },
    { id: "headphones", label: "Headphones", prompt: "a photo of over-ear headphones", category: "earbuds", device: "headphones" },
    { id: "fan", label: "Electric fan", prompt: "a photo of an electric standing fan", category: "fan", device: "electric fan" },
    { id: "generator", label: "Generator", prompt: "a photo of a petrol generator", category: "generator", device: "petrol generator" },
    { id: "remote", label: "Remote control", prompt: "a photo of a TV remote control", category: "remote", device: "remote control" },
    { id: "laptop", label: "Laptop", prompt: "a photo of a laptop computer", category: "laptop", device: "laptop" },
    { id: "kettle", label: "Electric kettle", prompt: "a photo of an electric kettle", category: "appliance", device: "electric kettle" },
    { id: "blender", label: "Blender", prompt: "a photo of a kitchen blender", category: "appliance", device: "blender" },
    { id: "tv", label: "Television", prompt: "a photo of a flat screen television", category: "appliance", device: "television TV" },
    { id: "controller", label: "Game controller", prompt: "a photo of a video game controller", category: "toy", device: "game controller" },
    { id: "powerbank", label: "Power bank", prompt: "a photo of a power bank battery pack", category: "toy", device: "power bank" },
    { id: "charger", label: "Charger / adapter", prompt: "a photo of a phone charger adapter", category: "toy", device: "charger adapter" },
    { id: "speaker", label: "Bluetooth speaker", prompt: "a photo of a portable bluetooth speaker", category: "toy", device: "bluetooth speaker" },
    { id: "watch", label: "Watch / smartwatch", prompt: "a photo of a wrist watch", category: "toy", device: "watch" },
    { id: "camera", label: "Camera", prompt: "a photo of a camera", category: "toy", device: "camera" },
    { id: "microwave", label: "Microwave oven", prompt: "a photo of a microwave oven", category: "appliance", device: "microwave oven" },
    { id: "fridge", label: "Fridge / freezer", prompt: "a photo of a refrigerator fridge", category: "appliance", device: "refrigerator fridge" },
    { id: "washer", label: "Washing machine", prompt: "a photo of a washing machine", category: "appliance", device: "washing machine" },
    { id: "tool", label: "Power tool", prompt: "a photo of a cordless power drill tool", category: "other", device: "power tool drill" },
    { id: "shoe", label: "Shoe / sneaker", prompt: "a photo of a shoe sneaker", category: "other", device: "shoe sneaker" },
    { id: "bag", label: "Bag / backpack", prompt: "a photo of a bag backpack", category: "other", device: "bag backpack" },
    { id: "furniture", label: "Furniture", prompt: "a photo of a chair furniture", category: "other", device: "furniture chair" },
    { id: "bicycle", label: "Bicycle", prompt: "a photo of a bicycle", category: "other", device: "bicycle" },
    { id: "toy", label: "Toy", prompt: "a photo of a children's toy", category: "toy", device: "electronic toy" }
  ];

  var ATTRIBUTE_LABELS = [
    { id: "plastic", label: "Plastic casing", prompt: "a plastic casing shell", query: "plastic casing" },
    { id: "metal", label: "Metal body", prompt: "a metal body casing", query: "metal body" },
    { id: "screws", label: "Screws visible", prompt: "visible screws on a device", query: "screws" },
    { id: "cracked-screen", label: "Cracked screen", prompt: "a cracked broken screen", query: "cracked screen" },
    { id: "battery-compartment", label: "Battery compartment", prompt: "an open battery compartment", query: "battery compartment" },
    { id: "usb", label: "USB port", prompt: "a USB charging port", query: "USB port" },
    { id: "led", label: "LED bulb / lens", prompt: "an LED bulb lens light", query: "LED" },
    { id: "buttons", label: "Buttons / switch", prompt: "buttons and a power switch", query: "button switch" },
    { id: "cable", label: "Cable / wire", prompt: "a cable wire cord", query: "cable" },
    { id: "label", label: "Printed label / text", prompt: "a printed label with text and model number", query: "model label" },
    { id: "rust", label: "Rust / corrosion", prompt: "rust corrosion damage", query: "corrosion" },
    { id: "cracked-plastic", label: "Cracked / broken plastic", prompt: "cracked broken plastic damage", query: "broken plastic" },
    { id: "circuit", label: "Circuit board inside", prompt: "an exposed electronic circuit board", query: "circuit board" },
    { id: "battery", label: "Battery", prompt: "a rechargeable battery cell", query: "battery" }
  ];

  function visionLabelByPrompt(prompt, set) {
    var list = set === "attribute" ? ATTRIBUTE_LABELS : VISION_LABELS;
    for (var i = 0; i < list.length; i++) if (list[i].prompt === prompt) return list[i];
    return null;
  }

  /* Merge classifier outputs from up to 4 angles: average scores per
     label, keep best single-photo score too. Input: array (per photo)
     of [{label: prompt, score}]. Output sorted desc with label meta. */
  function mergeVisionResults(perPhoto, set) {
    var agg = {};
    (perPhoto || []).forEach(function (results) {
      (results || []).forEach(function (r) {
        var meta = visionLabelByPrompt(r.label, set);
        if (!meta || typeof r.score !== "number") return;
        if (!agg[meta.id]) agg[meta.id] = { meta: meta, total: 0, count: 0, best: 0 };
        agg[meta.id].total += r.score; agg[meta.id].count++;
        if (r.score > agg[meta.id].best) agg[meta.id].best = r.score;
      });
    });
    return Object.keys(agg).map(function (id) {
      var a = agg[id];
      return { id: id, label: a.meta.label, prompt: a.meta.prompt,
               category: a.meta.category || null, device: a.meta.device || null,
               query: a.meta.query || null,
               score: a.total / Math.max(1, (perPhoto || []).length),
               best: a.best, photos: a.count };
    }).sort(function (x, y) { return y.score - x.score; });
  }

  /* Attributes worth showing: relative to the top attribute, so a flat
     distribution doesn't claim everything is present. */
  function pickAttributes(merged, max) {
    if (!merged || !merged.length) return [];
    var top = merged[0].score;
    return merged.filter(function (a, i) {
      return i < (max || 4) && a.score >= Math.max(0.08, top * 0.45);
    });
  }

  function isPublicImageUrl(u) {
    if (!u || typeof u !== "string") return false;
    try {
      var url = new URL(u.trim());
      if (url.protocol !== "https:" && url.protocol !== "http:") return false;
      if (/^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)) return false;
      return true;
    } catch (e) { return false; }
  }

  /* Reverse-image engines. byUrl = engine fetches a PUBLIC image URL
     itself (verified URL patterns 2026-12-21). landing = upload page
     for the copy/download-then-upload flow. FixAm never uploads the
     photo anywhere itself — the user taps, then pastes/uploads there. */
  function reverseLaunchers(publicUrl) {
    var has = isPublicImageUrl(publicUrl);
    var u = has ? enc(publicUrl.trim()) : null;
    return [
      { id: "lens", name: "Google Lens", strength: "Best product matching — the real Lens index",
        landing: "https://images.google.com/",
        byUrl: has ? "https://lens.google.com/uploadbyurl?url=" + u : null,
        instruction: "Tap the camera icon in the search bar, then paste (Ctrl/Cmd+V) or upload the prepared image." },
      { id: "bing", name: "Bing Visual Search", strength: "Strong shopping + similar products",
        landing: "https://www.bing.com/visualsearch",
        byUrl: has ? "https://www.bing.com/images/searchbyimage?cbir=sbi&imgurl=" + u : null,
        instruction: "Paste the image or upload the prepared file in the visual search box." },
      { id: "yandex", name: "Yandex Images", strength: "Often best for exact object / gadget matches",
        landing: "https://yandex.com/images/",
        byUrl: has ? "https://yandex.com/images/search?rpt=imageview&url=" + u : null,
        instruction: "Tap the camera icon, then upload the prepared image." },
      { id: "tineye", name: "TinEye", strength: "Finds copies of this exact image online",
        landing: "https://tineye.com/",
        byUrl: has ? "https://tineye.com/search?url=" + u : null,
        instruction: "Upload the prepared image on the TinEye homepage." }
    ];
  }

  /* "Find the same / similar product" + "identify this" searches,
     built from detected label + OCR + attributes + colour. */
  function matchPhrase(input) {
    input = input || {};
    var parts = [];
    var dev = clean(input.device);
    if (dev) parts.push(dev);
    else if (input.visionLabel) parts.push(clean(input.visionLabel));
    if (input.ocrModel) parts.push(clean(input.ocrModel));
    if (input.colour) parts.push(clean(input.colour));
    (input.attributes || []).slice(0, 2).forEach(function (a) {
      if (a && parts.join(" ").toLowerCase().indexOf(String(a).toLowerCase()) < 0) parts.push(a);
    });
    return clean(parts.join(" ")) || devicePhrase(input);
  }

  function similarQueries(input) {
    var phrase = matchPhrase(input);
    function add(source, label, query, url, why) {
      return { source: source, label: label, query: query, url: url, why: why, kind: "search" };
    }
    return [
      add("Shopping", "Google Shopping: same / similar product", phrase,
        "https://www.google.com/search?tbm=shop&q=" + enc(phrase),
        "Product listings that look like yours — compare photos to confirm the exact model."),
      add("Shopping", "Temu: find it where it likely came from", phrase,
        "https://www.temu.com/search_result.html?search_key=" + enc(phrase),
        "No-name gadgets often trace back to a Temu listing with the real product name."),
      add("Shopping", "AliExpress: same / similar", phrase,
        "https://www.aliexpress.com/wholesale?SearchText=" + enc(phrase),
        "Listings + buyer photos help confirm the model and spare parts."),
      add("Shopping", "Jumia: buy / compare in Nigeria", phrase,
        "https://www.jumia.com.ng/catalog/?q=" + enc(phrase),
        "Local price check — sometimes replacement beats repair."),
      add("Web", "Identify this: web search", phrase + " what is this model",
        "https://www.google.com/search?q=" + enc(phrase + " what is this model"),
        "Identification threads and product pages for the exact item."),
      add("Web", "Image results to eyeball the match", phrase,
        "https://www.google.com/search?tbm=isch&q=" + enc(phrase),
        "Scroll images until one matches your photo — then open its page for the model name.")
    ];
  }

  /* Dominant colours from sampled RGB pixels (pure; app feeds canvas
     samples). Returns [{name, hex, share}] sorted desc. */
  var COLOUR_NAMES = [
    ["black", 0, 0, 0], ["white", 245, 245, 245], ["grey", 128, 128, 128],
    ["silver", 190, 195, 200], ["red", 200, 40, 40], ["orange", 235, 130, 30],
    ["yellow", 240, 205, 40], ["green", 45, 160, 70], ["teal", 20, 170, 160],
    ["blue", 40, 90, 210], ["purple", 130, 70, 190], ["pink", 240, 140, 180],
    ["brown", 130, 85, 50], ["gold", 200, 165, 60]
  ];
  function colourName(r, g, b) {
    var best = "grey", bestD = Infinity;
    COLOUR_NAMES.forEach(function (c) {
      var d = (r - c[1]) * (r - c[1]) + (g - c[2]) * (g - c[2]) + (b - c[3]) * (b - c[3]);
      if (d < bestD) { bestD = d; best = c[0]; }
    });
    return best;
  }
  function dominantColours(pixels, max) {
    var counts = {}, total = 0, sums = {};
    (pixels || []).forEach(function (p) {
      if (!p || p.length < 3) return;
      var name = colourName(p[0], p[1], p[2]);
      counts[name] = (counts[name] || 0) + 1; total++;
      if (!sums[name]) sums[name] = [0, 0, 0];
      sums[name][0] += p[0]; sums[name][1] += p[1]; sums[name][2] += p[2];
    });
    if (!total) return [];
    return Object.keys(counts).map(function (name) {
      var n = counts[name], s = sums[name];
      function hx(v) { return ("0" + Math.round(v / n).toString(16)).slice(-2); }
      return { name: name, hex: "#" + hx(s[0]) + hx(s[1]) + hx(s[2]), share: n / total };
    }).sort(function (a, b) { return b.share - a.share; }).slice(0, max || 3);
  }

  function imageQualityTips(meta) {
    meta = meta || {};
    var tips = [];
    if (meta.width && meta.height && Math.min(meta.width, meta.height) < 500)
      tips.push("Photo is small — move closer so the object fills the frame.");
    if (typeof meta.brightness === "number" && meta.brightness < 0.25)
      tips.push("Photo looks dark — brighter light helps both AI and Lens.");
    if (typeof meta.brightness === "number" && meta.brightness > 0.92)
      tips.push("Photo looks washed out — avoid direct flash glare on the label.");
    if ((meta.photoCount || 1) < 2)
      tips.push("Add another angle (back / label side) — up to 4 photos merge into one guess.");
    tips.push("Plain background, label straight-on and readable beats any filter.");
    return tips;
  }

  return {
    CATEGORIES: CATEGORIES, SYMPTOMS: SYMPTOMS, SYMPTOM_GROUPS: SYMPTOM_GROUPS,
    SAFETY: SAFETY,
    HIDDEN_FASTENERS: HIDDEN_FASTENERS, DEMO: DEMO,
    catById: catById, symById: symById, symptomLabel: symptomLabel,
    symptomsByGroup: symptomsByGroup, detailTerms: detailTerms,
    devicePhrase: devicePhrase,
    buildQueries: buildQueries, ifixitQuery: ifixitQuery,
    rankGuides: rankGuides, dedupeQueries: dedupeQueries, SYMPTOM_TERMS: SYMPTOM_TERMS,
    ocrCandidates: ocrCandidates, safetyFor: safetyFor, toolsFor: toolsFor,
    checklistFor: checklistFor, encodePack: encodePack, decodePack: decodePack,
    clean: clean,
    QUICK_MODEL: QUICK_MODEL, DEEP_MODEL: DEEP_MODEL,
    VISION_MODEL: VISION_MODEL, shouldAutoIdentify: shouldAutoIdentify,
    IMAGENET_MAP: IMAGENET_MAP, mapImageNetLabel: mapImageNetLabel,
    mapQuickResults: mapQuickResults,
    VISION_LABELS: VISION_LABELS,
    ATTRIBUTE_LABELS: ATTRIBUTE_LABELS, visionLabelByPrompt: visionLabelByPrompt,
    mergeVisionResults: mergeVisionResults, pickAttributes: pickAttributes,
    isPublicImageUrl: isPublicImageUrl, reverseLaunchers: reverseLaunchers,
    matchPhrase: matchPhrase, similarQueries: similarQueries,
    colourName: colourName, dominantColours: dominantColours,
    imageQualityTips: imageQualityTips
  };
});
