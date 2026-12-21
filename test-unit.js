/* FixAm unit tests — node test-unit.js */
const C = require("./site/core.js");
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("PASS —", name); }
  else { fail++; console.log("FAIL —", name, extra || ""); }
}

/* categories & symptoms */
ok("10 categories", C.CATEGORIES.length === 10);
ok("10 symptoms", C.SYMPTOMS.length === 10);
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

console.log("\n" + pass + "/" + (pass + fail) + " unit tests passed");
process.exit(fail ? 1 : 0);
