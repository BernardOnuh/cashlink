// Captures the real Cashlink interface for the demo video (Playwright driving Google Chrome).
// Needs a local instance reading the sample store:  CASHLINK_STORE_FILE=video/capture/demo-store.json npx next start -p 3301
// The settlement states (settling / paid / activity) use SAMPLE records written here, until a real mainnet run replaces them.
//   node capture/capture.mjs [http://127.0.0.1:3301]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const base = process.argv[2] ?? "http://127.0.0.1:3301";
const out = fileURLToPath(new URL("../public/shots/", import.meta.url));
const storeFile = fileURLToPath(new URL("./demo-store.json", import.meta.url));
mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hx = n => "0x" + randomBytes(n).toString("hex");
const log = s => console.log("✓ " + s);

const INVOICE = { usd: "250", name: "Alex Rivera", memo: "Brand identity · invoice #12", wallet: "0x7a3b5e2c91f04d8b6a1c3e9d5f7b2a4c6e8d0f12" };
const data = { capturedAt: new Date().toISOString(), sample: true, rects: {} };

const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const desk = () => browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: "light" });
const phone = () => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: "light", isMobile: true, hasTouch: true });
const rect = async (p, sel, name) => { const b = await p.locator(sel).first().boundingBox(); if (b) data.rects[name] = b; return b; };
const waitQuote = async p => { for (let i = 0; i < 60; i++) { if (/≈\s*₦/.test(await p.evaluate(() => document.body.innerText))) return; await sleep(300); } };

// ---------- 1. create a link ----------
let p = await (await desk()).newPage();
await p.goto(base + "/", { waitUntil: "networkidle" });
await waitQuote(p); await sleep(600);
await p.screenshot({ path: out + "home.png" }); log("home");

await p.fill("#amt", INVOICE.usd);
await p.fill("#nm", INVOICE.name);
await p.fill("#wl", INVOICE.wallet);
await p.fill("#mm", INVOICE.memo);
await sleep(500); await waitQuote(p); await sleep(900);
await p.screenshot({ path: out + "home-filled.png" }); log("home filled");
await rect(p, ".receipt", "previewReceipt");
await rect(p, ".chips", "chips");
await rect(p, "#amt", "amount");
await rect(p, "#wl", "wallet");
await p.locator(".receipt").first().screenshot({ path: out + "preview.png" });
data.quoteText = await p.locator(".convert .v").first().innerText();

await p.locator("button.primary:visible", { hasText: "Create link" }).first().click();
await sleep(900);
await p.evaluate(() => scrollTo(0, 0)); await sleep(300);
await p.screenshot({ path: out + "home-link.png" }); log("link ready");
const link = await p.locator(".linkbox code").first().innerText();
await rect(p, ".linkbox", "linkbox");
data.link = link;
const code = link.split("/pay/")[1];
const inv = JSON.parse(Buffer.from(code.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));

// live quote for the sample receipt
const q = await (await fetch(`${base}/api/quote?cur=cNGN&usd=${INVOICE.usd}`)).json();
const received = Number(q.local).toFixed(2);
const nice = x => Number(x).toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
data.received = received; data.rate = (q.rate).toFixed(2);

// ---------- 2. client pays ----------
p = await (await desk()).newPage();
await p.goto(link, { waitUntil: "networkidle" });
await waitQuote(p); await sleep(700);
await p.screenshot({ path: out + "pay.png" }); log("pay");
await rect(p, ".receipt", "payReceipt");
await p.locator("button.primary:visible", { hasText: "Choose a wallet" }).first().click();
await sleep(1800);
await p.screenshot({ path: out + "pay-wallets.png" }); log("wallet picker");

// ---------- 3. settlement (sample records) ----------
const paymentTx = hx(32), swapTx = hx(32), payoutTx = hx(32), from = "0x" + randomBytes(20).toString("hex");
const t0 = Date.now();
const at = s => new Date(t0 + s * 1000).toISOString();
const baseRec = { paymentTx, invoiceId: inv.id, name: inv.name, to: inv.to, from, cur: inv.cur, usd: inv.usd, memo: inv.memo, createdAt: at(0), updatedAt: at(0) };
const settling = { ...baseRec, status: "processing", steps: [
  { at: at(4), text: `Received ${inv.usd} USD₮ from the client`, tx: paymentTx },
] };
const paid = { ...baseRec, status: "paid", swapTx, payoutTx, received, receivedRaw: "0", rate: data.rate, steps: [
  { at: at(4), text: `Received ${inv.usd} USD₮ from the client`, tx: paymentTx },
  { at: at(19), text: `Converted on Textile FX: ${inv.usd} USD₮ → ${nice(received)} cNGN`, tx: swapTx },
  { at: at(26), text: `Paid ${nice(received)} cNGN to ${inv.name}`, tx: payoutTx },
] };
writeFileSync(storeFile, JSON.stringify({ [paymentTx]: settling }, null, 2));
p = await (await desk()).newPage();
await p.goto(`${link}?tx=${paymentTx}`, { waitUntil: "networkidle" });
await sleep(1500);
await p.screenshot({ path: out + "pay-settling.png" }); log("settling");

writeFileSync(storeFile, JSON.stringify({ [paymentTx]: paid }, null, 2));
p = await (await desk()).newPage();
await p.goto(`${link}?tx=${paymentTx}`, { waitUntil: "networkidle" });
await sleep(2500);
await p.screenshot({ path: out + "pay-paid.png" }); log("paid");
await rect(p, ".receipt", "paidReceipt");
await rect(p, "#progress", "progress");

// activity with a few sample settlements
const more = [
  { name: "Mariana Costa", cur: "wARS", usd: "120", memo: "Landing page copy", received: (120 * 1752.3).toFixed(2), rate: "1752.30" },
  { name: "Dewi Lestari", cur: "cNGN", usd: "60", memo: "App icon set", received: (60 * Number(data.rate)).toFixed(2), rate: data.rate },
].map((m, i) => ({ ...baseRec, ...m, paymentTx: hx(32), swapTx: hx(32), payoutTx: hx(32), to: "0x" + randomBytes(20).toString("hex"), status: "paid", steps: [], createdAt: at(-3600 * (i + 2)) }));
writeFileSync(storeFile, JSON.stringify(Object.fromEntries([paid, ...more].map(r => [r.paymentTx, r])), null, 2));
p = await (await desk()).newPage();
await p.goto(base + "/activity", { waitUntil: "networkidle" });
await sleep(800);
await p.screenshot({ path: out + "activity.png" }); log("activity");

// ---------- 4. phone ----------
p = await (await phone()).newPage();
await p.goto(`${link}?tx=${paymentTx}`, { waitUntil: "networkidle" });
await sleep(2500);
await p.screenshot({ path: out + "m-paid.png" }); log("phone paid");
p = await (await phone()).newPage();
await p.goto(link, { waitUntil: "networkidle" });
await waitQuote(p); await sleep(800);
await p.screenshot({ path: out + "m-pay.png" }); log("phone pay");
p = await (await phone()).newPage();
await p.goto(base + "/", { waitUntil: "networkidle" });
await p.fill("#amt", INVOICE.usd); await p.fill("#nm", INVOICE.name); await p.fill("#wl", INVOICE.wallet);
await sleep(500); await waitQuote(p); await sleep(800);
await p.evaluate(() => scrollTo(0, 420)); await sleep(400);
await p.screenshot({ path: out + "m-home.png" }); log("phone create");

writeFileSync(out + "data.json", JSON.stringify(data, null, 2));
await browser.close();
log("done → public/shots");
