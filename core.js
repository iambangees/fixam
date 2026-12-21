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

  var SYMPTOMS = [
    { id: "dead", label: "Won't turn on", phrases: ["not turning on", "won't power on fix"] },
    { id: "flicker", label: "Flickering / shaking", phrases: ["flickering fix", "loose connection flickering"] },
    { id: "wontopen", label: "Won't open / disassemble", phrases: ["how to open disassembly", "teardown open casing"] },
    { id: "broken", label: "Broken part", phrases: ["broken part replacement", "repair broken"] },
    { id: "battery", label: "Battery problem", phrases: ["battery replacement", "battery not lasting fix"] },
    { id: "charging", label: "Not charging", phrases: ["not charging fix", "charging port repair"] },
    { id: "noise", label: "Strange noise", phrases: ["making noise fix", "rattling noise repair"] },
    { id: "water", label: "Water damage", phrases: ["water damage repair", "dropped in water fix"] },
    { id: "button", label: "Button / switch faulty", phrases: ["button not working fix", "switch repair"] },
    { id: "learn", label: "Just want to learn how it works", phrases: ["teardown how it works", "inside explained"] }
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
    var sym = symById(input.symptom);
    var extra = clean(input.details);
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
      dev + " teardown disassembly",
      "https://www.youtube.com/results?search_query=" + enc(dev + " teardown disassembly"),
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
    var p = { d: clean(input.device), c: input.category, s: input.symptom, x: clean(input.details) };
    return btoa(unescape(encodeURIComponent(JSON.stringify(p))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePack(str) {
    try {
      var b64 = String(str).replace(/-/g, "+").replace(/_/g, "/");
      var p = JSON.parse(decodeURIComponent(escape(atob(b64))));
      return { device: p.d || "", category: p.c || "other", symptom: p.s || "", details: p.x || "" };
    } catch (e) { return null; }
  }

  return {
    CATEGORIES: CATEGORIES, SYMPTOMS: SYMPTOMS, SAFETY: SAFETY,
    HIDDEN_FASTENERS: HIDDEN_FASTENERS, DEMO: DEMO,
    catById: catById, symById: symById, devicePhrase: devicePhrase,
    buildQueries: buildQueries, ifixitQuery: ifixitQuery,
    ocrCandidates: ocrCandidates, safetyFor: safetyFor, toolsFor: toolsFor,
    checklistFor: checklistFor, encodePack: encodePack, decodePack: decodePack,
    clean: clean
  };
});
