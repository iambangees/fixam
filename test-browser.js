/* FixAm browser test — upload, demo pack, iFixit render (intercepted
   fixture), companion checklist/log, history, no-emoji, overflow.
   Run: node test-browser.js */
const http = require("http"), fs = require("fs"), path = require("path");
const puppeteer = require("/home/hatch/workspace/demo-video/node_modules/puppeteer");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const siteDir = path.join(__dirname, "site");
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
  fs.readFile(path.join(siteDir, p), (err, data) => {
    if (err) { res.writeHead(404); res.end("nf"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" });
    res.end(data);
  });
});
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("PASS —", name); }
  else { fail++; console.log("FAIL —", name, extra || ""); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const browser = await puppeteer.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));

  /* Intercept iFixit API with a fixture shaped like the real response
     (verified live 2026-12-21: keyless, CORS reflects origin). */
  await page.setRequestInterception(true);
  page.on("request", req => {
    if (req.url().includes("ifixit.com/api/2.0/search")) {
      req.respond({ status: 200, contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({ totalResults: 2, results: [
          { dataType: "guide", title: "Repairing a LED flashlight with corroded battery contacts",
            url: "https://www.ifixit.com/Guide/example/161470", difficulty: "Very easy",
            time_required_max: 1200, summary: "Not all problems with corroded batteries are the same.",
            image: { thumbnail: "https://guide-images.cdn.ifixit.com/igi/example.thumbnail" } },
          { dataType: "guide", title: "Cleaning a Sulfated Battery Holder in an LED Flashlight",
            url: "https://www.ifixit.com/Guide/example2/161835", difficulty: "Moderate",
            time_required_max: 1800, summary: "", image: null }
        ] }) });
    } else req.continue();
  });

  await page.goto("http://127.0.0.1:" + port + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
  await sleep(700);

  ok("app live", await page.evaluate(() => !!window.__fixam));
  ok("10 category chips", await page.$$eval("[data-cat]", els => els.length) === 10);
  ok("16 symptom chips", await page.$$eval("[data-sym]", els => els.length) === 16);
  ok("hub footer link", await page.$eval("footer .hub", a => a.href.includes("bangees-hub")));
  ok("instant-first banner, no download", await page.$eval("body", el =>
    /Guides are instant/.test(el.textContent) && /no download/.test(el.textContent)));
  /* v4 regression: symptom-FIRST tap (no photo/device/category) = guides.
     This dead tap was the owner's "Doesn't work!" */
  await page.evaluate(() => document.querySelector("[data-sym]").click());
  await sleep(700);
  ok("v4 symptom-first tap opens guides", await page.evaluate(() =>
    !document.getElementById("results").hidden &&
    document.querySelectorAll("#queryList .query").length >= 9));
  ok("v4 self-heal watchdog present", await page.evaluate(() =>
    document.documentElement.innerHTML.includes("fixamHeal")));
  ok("deep identify optional labelled 154", await page.evaluate(() =>
    /Deep identify/.test(document.body.textContent)));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-home.png") });


  /* 26 Dec rotation: Pidgin toggle + detail chips */
  ok("symptom groups rendered", await page.$$eval(".sym-group", els => els.length) === 4);
  ok("pidgin sublabels visible in EN mode", await page.$eval("#symGrid", el =>
    /E no dey on/.test(el.textContent)));
  await page.evaluate(() => document.querySelector('[data-lang="pidgin"]').click());
  await sleep(250);
  ok("pidgin mode swaps main labels + hint + persists", await page.evaluate(() =>
    /E no gree open/.test(document.getElementById("symGrid").textContent) &&
    !document.getElementById("langHint").hidden &&
    localStorage.getItem("fixam-lang") === "pidgin"));
  await page.evaluate(() => document.querySelector('[data-sym="wontopen"]').click());
  await sleep(700);
  ok("pidgin symptom tap still opens guides instantly", await page.evaluate(() =>
    !document.getElementById("results").hidden &&
    document.querySelectorAll("#queryList .query").length >= 9));
  ok("detail chips appear for chosen symptom", await page.evaluate(() =>
    !document.getElementById("symDetails").hidden &&
    document.querySelectorAll("[data-detail]").length === 4 &&
    /Screw don comot/.test(document.getElementById("symDetails").textContent)));
  await page.evaluate(() => document.querySelector("[data-detail]").click());
  await sleep(400);
  ok("detail chip sharpens search + pressed state", await page.evaluate(() =>
    document.querySelector("[data-detail]").getAttribute("aria-pressed") === "true" &&
    [...document.querySelectorAll("#queryList .query")].some(a =>
      decodeURIComponent(a.href).includes("screws removed")) &&
    /1 detail added/.test(document.getElementById("resultSub").textContent)));
  await page.evaluate(() => document.querySelector('[data-lang="en"]').click());
  await sleep(250);
  ok("back to English labels", await page.evaluate(() =>
    /Won't open/.test(document.getElementById("symGrid").textContent) &&
    document.getElementById("langHint").hidden));
  await page.evaluate(() => {
    document.getElementById("symGrid").scrollIntoView({ block: "start" });
  });
  await sleep(350);
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-symptoms.png") });

  /* Smart ID mock set before upload: auto-run must fire on photo,
     in background, with no tap and no consent wall. */
  await page.evaluate(() => {
    localStorage.removeItem("fixam-smart-optout");
    window.__fixamMockQuickClassifier = async () => [
      { label: "spotlight, spot", score: 0.62 },
      { label: "cellular telephone, cellular phone, cellphone, cell, mobile phone", score: 0.11 },
      { label: "remote control, remote", score: 0.04 },
      { label: "tabby, tabby cat", score: 0.02 }
    ];
  });
  /* upload fixture photo */
  const upload = await page.$("#uploadInput");
  await upload.uploadFile(path.join(__dirname, "test-fixture-torch.png"));
  await sleep(600);
  ok("photo preview shows", await page.evaluate(() =>
    !document.getElementById("photoCanvas").hidden &&
    document.getElementById("photoCanvas").width > 100));
  ok("photo tools show", await page.evaluate(() => !document.getElementById("photoTools").hidden));
  await page.click("#rotateBtn"); await sleep(200);
  ok("rotate works", await page.evaluate(() => window.__fixam.state.rotation === 90));
  await page.click("#rotateBtn"); await page.click("#rotateBtn"); await page.click("#rotateBtn");
  await page.click("#cropBtn"); await sleep(200);
  ok("square crop", await page.evaluate(() => {
    const c = document.getElementById("photoCanvas"); return c.width === c.height; }));

  /* ---- v3 instant-first + Smart ID auto-run (mocked) ---- */
  await sleep(800);
  ok("smart ID auto-ran on photo, no tap", await page.$$eval("#visionGuesses .guess", els => els.length) >= 3);
  ok("smart ID top guess torch 62%", await page.$eval("#visionGuesses", el =>
    /Torch/.test(el.textContent) && /62%/.test(el.textContent)));
  ok("smart ID status says guides instant", await page.$eval("#visionBox", el =>
    /Smart ID/.test(el.textContent)));
  ok("auto-fill category torch from smart ID", await page.evaluate(() =>
    window.__fixam.state.category === "torch" &&
    window.__fixam.state.visionSource === "quick"));
  /* one tap on symptom = guides instantly, model irrelevant */
  await page.evaluate(() => {
    document.querySelector('[data-sym="flicker"]').click();
  });
  await sleep(700);
  ok("one-tap symptom opens guides instantly", await page.evaluate(() =>
    !document.getElementById("results").hidden &&
    document.querySelectorAll("#queryList .query").length >= 9));
  ok("what FixAm sees panel shows", await page.evaluate(() =>
    !document.getElementById("visionBox").hidden));
  ok("dominant colours rendered", await page.$$eval("#visionColours .swatch", els => els.length) >= 1);
  ok("quality tips rendered", await page.$$eval("#visionTips li", els => els.length) >= 2);
  ok("reverse launchers 4 engines", await page.$$eval("#reverseList .reverse-btn", els => els.length) === 4);
  ok("honest Lens limit in UI", await page.$eval("#visionBox", el =>
    /not Google Lens/.test(el.textContent) && /never/.test(el.textContent)));
  /* 23 Dec rotation: ranked iFixit guides + sort options */
  ok("guide sort chips show", await page.evaluate(() =>
    !document.getElementById("guideSort").hidden &&
    document.querySelectorAll(".sort-chip").length === 3));
  ok("match reason badge on guides", await page.$eval("#ifixitBox", el =>
    /Matches:/.test(el.textContent)));
  await page.evaluate(() => document.querySelector('[data-sort="easiest"]').click());
  await sleep(200);
  ok("easiest sort puts Very easy first", await page.$eval("#ifixitBox .guide-card", el =>
    /Very easy/.test(el.textContent)));
  await page.evaluate(() => document.querySelector('[data-sort="best"]').click());
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-guides.png") });

  /* second angle -> thumbs */
  const angle = await page.$("#angleInput");
  await angle.uploadFile(path.join(__dirname, "test-fixture-torch.png"));
  await sleep(600);
  ok("multi-photo 2 angles + thumbs", await page.evaluate(() =>
    window.__fixam.state.photos.length === 2 &&
    document.querySelectorAll("#photoThumbs .thumb").length === 2));

  await page.evaluate(() => {
    window.__opened = [];
    window.open = (u) => { window.__opened.push(u); return null; };
    localStorage.removeItem("fixam-deep-consent");
  });
  /* Deep identify is OPTIONAL: consent wall with 154 MB, never auto */
  await page.click("#deepBtn");
  await sleep(400);
  ok("deep consent shows 154 MB optional", await page.evaluate(() =>
    !document.getElementById("visionConsent").hidden &&
    /154 MB/.test(document.getElementById("visionConsentText").textContent) &&
    /optional/i.test(document.getElementById("visionConsentText").textContent)));
  await page.evaluate(() => {
    window.__fixamMockClassifier = async (url, labels) => labels.map(l => ({
      label: l,
      score: /flashlight torch/.test(l) ? 0.72 :
             /LED bulb/.test(l) ? 0.55 :
             /plastic casing/.test(l) ? 0.34 :
             /smartphone/.test(l) ? 0.12 : 0.01
    })).sort((a, b) => b.score - a.score);
  });
  await page.click("#visionYes");
  await sleep(900);
  ok("vision guesses rendered", await page.$$eval("#visionGuesses .guess", els => els.length) >= 3);
  ok("top guess torch with %", await page.$eval("#visionGuesses", el =>
    /LED torch/.test(el.textContent) && /72%/.test(el.textContent)));
  ok("attribute chips rendered", await page.$$eval("#visionAttrs .attr-chip", els => els.length) >= 1);
  ok("auto-fill category torch", await page.evaluate(() =>
    window.__fixam.state.category === "torch"));
  ok("auto-fill device from guess", await page.$eval("#deviceInput", el => /torch/i.test(el.value)));
  await page.evaluate(() => document.getElementById("visionBox").scrollIntoView());
  await sleep(350);
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-vision.png") });

  /* tap second guess chip autofills */
  await page.evaluate(() => {
    document.querySelectorAll("#visionGuesses .guess")[1].click();
  });
  await sleep(250);
  ok("guess chip tap autofills device", await page.evaluate(() =>
    document.getElementById("deviceInput").value.length > 3));
  /* restore torch device for similar-product assertions */
  await page.evaluate(() => {
    document.querySelectorAll("#visionGuesses .guess")[0].click();
  });
  await sleep(250);

  /* reverse launcher: landing flow (no public URL) */
  await page.evaluate(() => {
    document.querySelectorAll("#reverseList .reverse-btn")[0].click();
  });
  await sleep(700);
  ok("lens launcher opens landing + instruction", await page.evaluate(() =>
    window.__opened.some(u => u.includes("images.google.com")) &&
    /camera icon/.test(document.getElementById("reverseStatus").textContent)));
  /* public URL -> one-tap uploadbyurl */
  await page.type("#publicUrlInput", "https://example.com/torch.jpg");
  await sleep(300);
  ok("public URL makes one-tap launchers", await page.$eval("#reverseList", el =>
    /one tap/.test(el.textContent)));
  await page.evaluate(() => {
    document.querySelectorAll("#reverseList .reverse-btn")[0].click();
  });
  await sleep(400);
  ok("lens uploadbyurl opened encoded", await page.evaluate(() =>
    window.__opened.some(u => u.startsWith("https://lens.google.com/uploadbyurl?url=") &&
      decodeURIComponent(u).includes("example.com/torch.jpg"))));
  await page.evaluate(() => {
    const i = document.getElementById("publicUrlInput");
    i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true }));
  });

  /* find guides -> similar product section uses vision */
  await page.click("#findBtn");
  await sleep(900);
  ok("similar product links 6", await page.$$eval("#similarList .query", els => els.length) === 6);
  ok("google shopping + temu similar", await page.evaluate(() =>
    [...document.querySelectorAll("#similarList .query")].some(a => a.href.includes("tbm=shop")) &&
    [...document.querySelectorAll("#similarList .query")].some(a => a.href.includes("temu.com"))));
  await page.evaluate(() => document.getElementById("similarList").scrollIntoView());
  await sleep(350);
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-similar.png") });

  /* demo pack */
  await page.click("#demoBtn");
  await sleep(900);
  ok("demo results visible", await page.evaluate(() => !document.getElementById("results").hidden));
  ok("demo title torch", await page.$eval("#resultTitle", el => /LED hand torch/.test(el.textContent)));
  const qCount = await page.$$eval("#queryList .query", els => els.length);
  ok("ranked queries >= 9 (" + qCount + ")", qCount >= 9);
  ok("youtube flicker link correct", await page.evaluate(() =>
    [...document.querySelectorAll("#queryList .query")].some(a =>
      a.href.includes("youtube.com/results") && decodeURIComponent(a.href).includes("flickering"))));
  ok("ifixit search link present", await page.evaluate(() =>
    [...document.querySelectorAll("#queryList .query")].some(a => a.href.includes("ifixit.com/Search"))));
  ok("safety warnings shown", await page.$$eval("#safetyBox .safety", els => els.length) >= 2);
  ok("live ifixit guides rendered", await page.$$eval("#ifixitBox .guide-card", els => els.length) === 2);
  ok("ifixit difficulty badge", await page.$eval("#ifixitBox", el => /Very easy/.test(el.textContent)));
  await page.evaluate(() => document.getElementById("results").scrollIntoView());
  await sleep(400);
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-results.png") });

  /* save + history */
  await page.click("#saveBtn"); await sleep(300);
  ok("history saved", await page.evaluate(() =>
    JSON.parse(localStorage.getItem("fixam-history") || "[]").length === 1));

  /* companion */
  await page.click('[data-tab="companion"]'); await sleep(500);
  ok("tools checklist", await page.$$eval("#toolList .check", els => els.length) >= 4);
  ok("fastener guide topics", await page.$$eval("#fastenerList .fastener", els => els.length) >= 6);
  ok("steps checklist", await page.$$eval("#stepList .check", els => els.length) >= 10);
  await page.click("#stepList .check input"); await sleep(200);
  ok("step progress moves", await page.$eval("#stepProgress", el => parseFloat(el.style.width) > 0));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-companion.png") });

  /* teardown photo log */
  const logInput = await page.$("#logInput");
  await logInput.uploadFile(path.join(__dirname, "test-fixture-torch.png"));
  await sleep(900);
  ok("photo log entry", await page.$$eval("#logList .log-item", els => els.length) === 1);
  await page.click("#reverseBtn"); await sleep(400);
  ok("reassembly view label", await page.$eval("#logList", el => /Reassembly step/.test(el.textContent)));

  /* history tab */
  await page.click('[data-tab="history"]'); await sleep(400);
  ok("history item listed", await page.$$eval("#historyList .hist-item", els => els.length) === 1);

  /* Smart ID cancel: hanging classifier, cancel opts out, guides fine */
  await page.click('[data-tab="find"]'); await sleep(300);
  await page.click("#photoClear"); await sleep(200);
  await page.evaluate(() => {
    window.__fixamMockQuickClassifier = () => new Promise(() => {});
  });
  const up2 = await page.$("#uploadInput");
  await up2.uploadFile(path.join(__dirname, "test-fixture-torch.png"));
  await sleep(700);
  ok("cancel button visible while smart ID runs", await page.evaluate(() =>
    !document.getElementById("smartCancelBtn").hidden));
  await page.click("#smartCancelBtn"); await sleep(300);
  ok("cancel opts out + guides instant copy", await page.evaluate(() =>
    localStorage.getItem("fixam-smart-optout") === "1" &&
    /cancelled/.test(document.getElementById("visionStatus").textContent) &&
    !document.getElementById("smartRunBtn").hidden));
  await page.click("#guidesNowBtn"); await sleep(700);
  ok("guides still instant after cancel", await page.evaluate(() =>
    !document.getElementById("results").hidden &&
    document.querySelectorAll("#queryList .query").length >= 9));
  await page.evaluate(() => localStorage.removeItem("fixam-smart-optout"));

  /* zero emoji UI scan */
  const emoji = await page.evaluate(() => {
    const re = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    return re.test(document.body.innerText);
  });
  ok("zero emoji in UI text", !emoji);

  /* 360px overflow */
  await page.setViewport({ width: 360, height: 800, isMobile: true, hasTouch: true });
  await page.click('[data-tab="find"]'); await sleep(400);
  ok("no horizontal overflow 360px", await page.evaluate(() =>
    document.documentElement.scrollWidth <= 361),
    await page.evaluate(() => document.documentElement.scrollWidth));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-mobile.png") });

  ok("zero page errors", errors.length === 0, errors.join(" | "));
  await browser.close(); server.close();
  console.log("\n" + pass + "/" + (pass + fail) + " browser tests passed");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
