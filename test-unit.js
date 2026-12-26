/* FixAm unit tests — node test-unit.js */
const C = require("./site/core.js");
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("PASS —", name); }
  else { fail++; console.log("FAIL —", name, extra || ""); }
}

/* categories & symptoms */
ok("10 categories", C.CATEGORIES.length === 10);
ok("16 symptoms", C.SYMPTOMS.length === 16);
ok("torch category keywords", /flashlight/.test(C.catById("torch").keywords));
ok("unknown category falls back", C.catById("nope").id === "other");
ok("flicker symptom phrases", C.symById("flicker").phrases[0].includes("flickering"));
ok("unknown symptom null", C.symById("nope") === null);

/* device phrase: user words win, never invented */
ok("user device wins", C.devicePhrase({ device: "Tecno Spark 10", category: "phone" }) === "Tecno Spark 10");
ok("category fills gap", /flashlight/.test(C.devicePhrase({ device: "", category: "torch" })));
ok("other category generic", C.devicePhrase({ device: " ", category: "other" }) === "device");

/* query builder — demo case */
const demo = C.buildQueries(C.DEMO);
ok("demo queries >= 9", demo.length >= 9, demo.length);
ok("first is YouTube symptom fix", demo[0].source === "YouTube" && /flickering/.test(decodeURIComponent(demo[0].url)));
ok("teardown query present", demo.some(q => /teardown/.test(decodeURIComponent(q.url))));
ok("ifixit search link", demo.some(q => q.url.startsWith("https://www.ifixit.com/Search?query=")));
ok("manualslib link", demo.some(q => q.url.includes("manualslib.com/search")));
ok("jumia parts link", demo.some(q => q.url.includes("jumia.com.ng")));
ok("aliexpress parts link", demo.some(q => q.url.includes("aliexpress.com")));
ok("all urls https", demo.every(q => q.url.startsWith("https://")));
ok("all labelled search kind", demo.every(q => q.kind === "search"));
ok("queries URL-encoded", demo.every(q => !/\s/.test(q.url)));
ok("details included", decodeURIComponent(demo[0].url).includes("won't open") ||
   decodeURIComponent(demo[0].url).includes("wont") || demo[0].query.includes("screws"));

const wontOpen = C.buildQueries({ device: "LED torch", category: "torch", symptom: "wontopen", details: "" });
ok("wontopen adds casing query", wontOpen.some(q => /open casing/.test(q.query)));
const dead = C.buildQueries({ device: "", category: "generator", symptom: "dead", details: "" });
ok("generator dead query uses keywords", /generator/.test(dead[0].query) && /not turning on/.test(dead[0].query));

/* iFixit API query */
ok("ifixit query short", C.ifixitQuery({ device: "a b c d e f g", category: "other" }) === "a b c d e");
ok("ifixit demo query", C.ifixitQuery(C.DEMO) === "LED hand torch");

/* OCR cleanup */
const ocr = C.ocrCandidates("SMILING SHARK Model: SS-1042 Input DC 5V 2A Made in China | LED");
ok("ocr finds model SS-1042", ocr.models.includes("SS-1042"), JSON.stringify(ocr));
ok("ocr finds brand words", ocr.words.includes("SMILING") && ocr.words.includes("SHARK"));
ok("ocr cleaned strips junk", !ocr.cleaned.includes("|"));
ok("ocr empty safe", C.ocrCandidates("").models.length === 0);
ok("ocr dedupes", C.ocrCandidates("LED LED LED").words.filter(w => w === "LED").length === 1);

/* safety & tools */
ok("torch safety battery+electrical", C.safetyFor("torch").length === 2);
ok("generator safety fuel", C.safetyFor("generator").some(s => s.id === "fuel"));
ok("safety text present", C.safetyFor("phone").every(s => s.title && s.text.length > 30));
ok("tools per category", C.toolsFor("torch").length >= 4 && C.toolsFor("phone").some(t => /suction/i.test(t)));

/* checklist */
const steps = C.checklistFor({ category: "torch" });
ok("checklist 10 steps", steps.length === 10);
ok("checklist test-before-close", steps.some(s => /Test before fully closing/.test(s)));
ok("generator checklist fuel step", C.checklistFor({ category: "generator" }).some(s => /fuel tap/.test(s)));
ok("phone checklist backup step", C.checklistFor({ category: "phone" }).some(s => /Back up/.test(s)));

/* hidden fasteners educational content */
ok("fasteners >= 6 topics", C.HIDDEN_FASTENERS.length >= 6);
ok("clips covered", C.HIDDEN_FASTENERS.some(f => /clip/i.test(f.title)));
ok("glue covered", C.HIDDEN_FASTENERS.some(f => /glu/i.test(f.title)));

/* share pack round-trip */
const pack = C.encodePack({ device: "LED hand torch", category: "torch", symptom: "flicker", details: "won't open — ẹ jọ̀" });
const back = C.decodePack(pack);
ok("pack round-trip device", back.device === "LED hand torch");
ok("pack round-trip unicode details", back.details.includes("ẹ"));
ok("pack url-safe", !/[+/=]/.test(pack));
ok("bad pack null", C.decodePack("!!!notbase64!!!") === null);

/* demo integrity */
ok("demo is torch flicker", C.DEMO.category === "torch" && C.DEMO.symptom === "flicker");

/* ---- v2 image intelligence ---- */
ok("vision labels rich set >= 24", C.VISION_LABELS.length >= 24);
ok("vision labels map to real categories",
  C.VISION_LABELS.every(l => C.CATEGORIES.some(c => c.id === l.category)));
ok("attribute labels >= 12", C.ATTRIBUTE_LABELS.length >= 12);
ok("deep model optional 154MB labelled", C.DEEP_MODEL.downloadMB === 154 &&
  /154 MB/.test(C.DEEP_MODEL.note) && /optional/i.test(C.DEEP_MODEL.note) &&
  /never uploaded/.test(C.DEEP_MODEL.note));
ok("deep model id clip q8 wasm", C.DEEP_MODEL.id === "Xenova/clip-vit-base-patch32" &&
  C.DEEP_MODEL.dtype === "q8" && C.DEEP_MODEL.device === "wasm");
ok("quick model tiny mobilenet q8", C.QUICK_MODEL.id === "onnx-community/mobilenet_v2_1.0_224-ONNX" &&
  C.QUICK_MODEL.task === "image-classification" && C.QUICK_MODEL.dtype === "q8");
ok("quick model size small <20MB, model 3.5MB", C.QUICK_MODEL.downloadMB < 20 &&
  C.QUICK_MODEL.modelMB === 3.5 && /never wait/.test(C.QUICK_MODEL.note));
ok("auto-id default on", C.shouldAutoIdentify(null, false) === true &&
  C.shouldAutoIdentify({ effectiveType: "4g" }, false) === true);
ok("auto-id off when opted out / data saver / 2g",
  C.shouldAutoIdentify(null, true) === false &&
  C.shouldAutoIdentify({ saveData: true }, false) === false &&
  C.shouldAutoIdentify({ effectiveType: "2g" }, false) === false &&
  C.shouldAutoIdentify({ effectiveType: "slow-2g" }, false) === false);
const quick = C.mapQuickResults([[
  { label: "spotlight, spot", score: 0.62 },
  { label: "cellular telephone, cellular phone, cellphone, cell, mobile phone", score: 0.11 },
  { label: "tabby, tabby cat", score: 0.2 },
  { label: "remote control, remote", score: 0.04 }
], [
  { label: "table lamp", score: 0.3 },
  { label: "cellular telephone, cellular phone, cellphone, cell, mobile phone", score: 0.2 }
]]);
ok("quick map spotlight+lamp merge to torch top", quick[0].id === "torch" &&
  quick[0].category === "torch" && Math.abs(quick[0].score - 0.46) < 0.001,
  JSON.stringify(quick));
ok("quick map phone second, cat dropped", quick[1].id === "phone" &&
  !quick.some(g => /tabby/.test(g.label)));
ok("quick map categories real", C.IMAGENET_MAP.every(m =>
  C.CATEGORIES.some(c => c.id === m.category)));
ok("quick map empty safe", C.mapQuickResults([]).length === 0 &&
  C.mapImageNetLabel("golden retriever") === null);

const torchPrompt = C.VISION_LABELS.find(l => l.id === "torch").prompt;
const phonePrompt = C.VISION_LABELS.find(l => l.id === "phone").prompt;
const merged = C.mergeVisionResults([
  [{ label: torchPrompt, score: 0.8 }, { label: phonePrompt, score: 0.1 }],
  [{ label: torchPrompt, score: 0.6 }, { label: phonePrompt, score: 0.3 }],
  [{ label: "not a real prompt", score: 0.99 }]
], "category");
ok("merge averages angles, torch top", merged[0].id === "torch" &&
  Math.abs(merged[0].score - 1.4 / 3) < 0.001, JSON.stringify(merged[0]));
ok("merge keeps best + category + device", merged[0].best === 0.8 &&
  merged[0].category === "torch" && /torch/.test(merged[0].device));
ok("merge ignores unknown labels", merged.length === 2);
ok("merge empty safe", C.mergeVisionResults([], "category").length === 0);

const attrMerged = C.mergeVisionResults([[
  { label: C.ATTRIBUTE_LABELS.find(a => a.id === "led").prompt, score: 0.5 },
  { label: C.ATTRIBUTE_LABELS.find(a => a.id === "plastic").prompt, score: 0.3 },
  { label: C.ATTRIBUTE_LABELS.find(a => a.id === "rust").prompt, score: 0.02 }
]], "attribute");
const picked = C.pickAttributes(attrMerged, 4);
ok("pickAttributes keeps strong, drops weak",
  picked.some(a => a.id === "led") && picked.some(a => a.id === "plastic") &&
  !picked.some(a => a.id === "rust"), JSON.stringify(picked));

ok("public url https ok", C.isPublicImageUrl("https://example.com/a.jpg"));
ok("public url rejects blob/data/local",
  !C.isPublicImageUrl("blob:https://x/1") && !C.isPublicImageUrl("data:image/png;base64,xx") &&
  !C.isPublicImageUrl("http://localhost:8080/a.jpg") && !C.isPublicImageUrl(""));
const launch = C.reverseLaunchers("https://example.com/torch photo.jpg");
ok("4 reverse engines", launch.length === 4);
ok("lens uploadbyurl encoded", launch[0].byUrl ===
  "https://lens.google.com/uploadbyurl?url=" + encodeURIComponent("https://example.com/torch photo.jpg"));
ok("bing searchbyimage imgurl", launch[1].byUrl.includes("bing.com/images/searchbyimage?cbir=sbi&imgurl="));
ok("yandex imageview url", launch[2].byUrl.includes("yandex.com/images/search?rpt=imageview&url="));
ok("tineye search url", launch[3].byUrl.includes("tineye.com/search?url="));
const launchNoUrl = C.reverseLaunchers("");
ok("no public url -> landing only, no fake byUrl",
  launchNoUrl.every(e => e.byUrl === null && e.landing.startsWith("https://")));
ok("launchers carry paste/upload instruction",
  launchNoUrl.every(e => e.instruction.length > 20));

const sim = C.similarQueries({ device: "", category: "torch", visionLabel: "LED torch / flashlight",
  ocrModel: "SS-1042", colour: "black", attributes: ["LED", "plastic casing"] });
ok("similar queries 6", sim.length === 6);
ok("google shopping link", sim.some(q => q.url.includes("google.com/search?tbm=shop")));
ok("temu link", sim.some(q => q.url.includes("temu.com/search_result.html")));
ok("match phrase uses ocr+colour+attrs",
  /SS-1042/.test(sim[0].query) && /black/.test(sim[0].query) && /LED/.test(sim[0].query),
  sim[0].query);
ok("similar all https encoded", sim.every(q => q.url.startsWith("https://") && !/\s/.test(q.url)));

const upgraded = C.buildQueries({ device: "", category: "other", symptom: "wontopen",
  visionDevice: "LED hand torch flashlight", attributes: ["plastic casing", "screws"] });
ok("vision device fills query gap", /LED hand torch/.test(upgraded[0].query));
ok("attributes refine teardown query",
  upgraded.some(q => /plastic casing/.test(q.query) && /teardown/.test(q.query)));

const cols = C.dominantColours(
  Array(70).fill([10, 10, 10]).concat(Array(30).fill([220, 40, 40])), 3);
ok("dominant colour black first", cols[0].name === "black" && cols[0].share > 0.6);
ok("colour hex present", /^#[0-9a-f]{6}$/.test(cols[0].hex));
ok("colours empty safe", C.dominantColours([], 3).length === 0);
ok("colourName red", C.colourName(230, 30, 30) === "red");

const tips = C.imageQualityTips({ width: 320, height: 240, brightness: 0.1, photoCount: 1 });
ok("quality tips small+dark+angle", tips.length >= 4 &&
  tips.some(t => /closer/.test(t)) && tips.some(t => /dark/.test(t)) &&
  tips.some(t => /another angle/.test(t)));


/* 23 Dec rotation: guide ranking/dedupe/sort */
const guides = [
  { title: "Anker Flashlight Teardown", url: "https://www.ifixit.com/Guide/a/1", difficulty: "Moderate", time_required_max: 1800, summary: "Inside look" },
  { title: "Fixing Flickering LED Flashlight Contacts", url: "https://www.ifixit.com/Guide/b/2", difficulty: "Easy", time_required_max: 900, summary: "Corroded contacts cause flickering" },
  { title: "Fixing Flickering LED Flashlight Contacts", url: "https://www.ifixit.com/Guide/b/2?x=1", difficulty: "Easy" },
  { title: "Unrelated Phone Screen", url: "https://www.ifixit.com/Guide/c/3", difficulty: "Very easy", time_required_max: 300 }
];
const ranked = C.rankGuides(guides, { device: "LED flashlight", category: "torch", symptom: "flicker" });
ok("rank: symptom match first", /Flickering/.test(ranked[0].guide.title));
ok("rank: dedupes url+title", ranked.length === 3);
ok("rank: reasons explained", ranked[0].reasons.length > 0);
ok("rank easiest first", /Phone Screen/.test(C.rankGuides(guides, {symptom:"flicker"}, "easiest")[0].guide.title));
ok("rank quickest first", /Phone Screen/.test(C.rankGuides(guides, {symptom:"flicker"}, "quickest")[0].guide.title));
ok("rank empty safe", C.rankGuides([], {}).length === 0 && C.rankGuides(null).length === 0);
ok("dedupeQueries", C.dedupeQueries([{url:"https://a.com/x?q=1"},{url:"https://a.com/x?q=2"},{url:"https://a.com/x?q=1"}]).length === 2);


/* 26 Dec rotation: symptom library depth + Pidgin + detail chips */
ok("4 symptom groups cover all 16", C.symptomsByGroup().length === 4 &&
  C.symptomsByGroup().reduce((n,g)=>n+g.symptoms.length,0) === 16);
ok("every symptom has pidgin + icon + details", C.SYMPTOMS.every(s =>
  s.pidgin && s.icon && s.details.length >= 2 &&
  s.details.every(d => d.label && d.pidgin && d.query)));
ok("symptom ids unique", new Set(C.SYMPTOMS.map(s=>s.id)).size === 16);
ok("detail queries unique per symptom", C.SYMPTOMS.every(s =>
  new Set(s.details.map(d=>d.query)).size === s.details.length));
ok("pidgin label switch", C.symptomLabel(C.symById("dead"), "pidgin") === "E no dey on" &&
  C.symptomLabel(C.symById("dead"), "en") === "Won't turn on" &&
  C.symptomLabel(null, "pidgin") === "");
ok("new symptoms present", ["weak","overheating","smell","display","sound","stuck"]
  .every(id => C.symById(id)));
ok("detailTerms validates + dedupes + caps",
  C.detailTerms("flicker", ["flickers when shaken loose connection",
    "flickers when shaken loose connection", "bogus term",
    "works when tapped loose contact"]).length === 2);
ok("detailTerms wrong symptom rejected",
  C.detailTerms("dead", ["flickers when shaken loose connection"]).length === 0);
const detQ = C.buildQueries({ device: "LED torch", category: "torch", symptom: "flicker",
  details: "", detailTerms: ["flickers when shaken loose connection"] });
ok("detail term sharpens main search", /flickers when shaken/.test(detQ[0].query));
const smellQ = C.buildQueries({ device: "", category: "fan", symptom: "smell", details: "" });
ok("smell symptom searches burning", /burning smell/.test(smellQ[0].query));
const pack2 = C.decodePack(C.encodePack({ device: "fan", category: "fan", symptom: "noise",
  details: "", detailTerms: ["rattling noise inside", "bogus"] }));
ok("pack carries valid detail terms only",
  pack2.detailTerms.length === 1 && pack2.detailTerms[0] === "rattling noise inside");
const rankedDet = C.rankGuides([
  { title: "Flashlight repair", url: "https://www.ifixit.com/Guide/x/1" },
  { title: "Fix flickers when shaken loose connection in torch", url: "https://www.ifixit.com/Guide/y/2" }
], { device: "torch", category: "torch", symptom: "flicker",
     detailTerms: ["flickers when shaken loose connection"] });
ok("detail term boosts guide ranking", /flickers when shaken/.test(rankedDet[0].guide.title));

console.log("\n" + pass + "/" + (pass + fail) + " unit tests passed");
process.exit(fail ? 1 : 0);
