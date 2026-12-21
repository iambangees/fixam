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
  ok("10 symptom chips", await page.$$eval("[data-sym]", els => els.length) === 10);
  ok("hub footer link", await page.$eval("footer .hub", a => a.href.includes("bangees-hub")));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-home.png") });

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
