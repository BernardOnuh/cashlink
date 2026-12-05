// Settlement records, keyed by the client's payment tx hash.
// Upstash Redis (REST) when configured (Vercel), otherwise a JSON file in data/ for local runs.
import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Step = { at: string; text: string; tx?: string };
export type Settlement = {
  paymentTx: string;
  invoiceId: string;
  name: string;
  to: string;
  from?: string;
  cur: string;
  usd: string;
  memo: string;
  status: "processing" | "paid" | "paid_usdt" | "failed";
  steps: Step[];
  swapTx?: string;
  payoutTx?: string;
  receivedRaw?: string; // base units, kept so a retry after the swap only redoes the payout
  received?: string; // human units of the local currency (or USD₮ for paid_usdt)
  rate?: string;     // local per USD₮
  error?: string;
  createdAt: string;
  updatedAt: string;
};

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const PREFIX = "cashlink:";

async function redis(cmd: (string | number)[]) {
  const r = await fetch(URL_!, { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify(cmd), cache: "no-store" });
  const j = await r.json();
  if (j.error) throw new Error(`redis: ${j.error}`);
  return j.result;
}

// CASHLINK_STORE_FILE lets a local instance read a different file (used to capture the demo video).
const FILE = process.env.CASHLINK_STORE_FILE || join(process.cwd(), "data", "settlements.json");
const readFile = (): Record<string, Settlement> => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {});
const writeFile = (all: Record<string, Settlement>) => { mkdirSync(join(FILE, ".."), { recursive: true }); writeFileSync(FILE, JSON.stringify(all, null, 2)); };

export async function get(tx: string): Promise<Settlement | null> {
  tx = tx.toLowerCase();
  if (URL_) { const v = await redis(["GET", PREFIX + tx]); return v ? JSON.parse(v) : null; }
  return readFile()[tx] ?? null;
}

export async function put(s: Settlement) {
  const tx = s.paymentTx.toLowerCase();
  s.updatedAt = new Date().toISOString();
  if (URL_) {
    await redis(["SET", PREFIX + tx, JSON.stringify(s)]);
    await redis(["ZADD", PREFIX + "index", Date.parse(s.createdAt), tx]);
    return;
  }
  const all = readFile(); all[tx] = s; writeFile(all);
}

/** Take the lock on a payment. Returns false if another worker holds it (and it isn't stale) or it is already settled. */
export async function claim(tx: string, fresh: Settlement): Promise<{ ok: boolean; existing: Settlement | null }> {
  tx = tx.toLowerCase();
  if (URL_) {
    const got = await redis(["SET", PREFIX + "lock:" + tx, "1", "NX", "EX", 600]);
    const existing = await get(tx);
    if (got !== "OK") return { ok: false, existing };
    if (existing && existing.status !== "failed") { return { ok: false, existing }; }
    await put(existing ? { ...existing, status: "processing", error: undefined } : fresh);
    return { ok: true, existing };
  }
  const existing = readFile()[tx] ?? null;
  const stale = existing?.status === "processing" && Date.now() - Date.parse(existing.updatedAt) > 10 * 60_000;
  if (existing && existing.status !== "failed" && !stale) return { ok: false, existing };
  await put(existing ? { ...existing, status: "processing", error: undefined } : fresh);
  return { ok: true, existing };
}

export async function release(tx: string) {
  if (URL_) await redis(["DEL", PREFIX + "lock:" + tx.toLowerCase()]);
}

export async function list(limit = 100): Promise<Settlement[]> {
  if (URL_) {
    const keys: string[] = await redis(["ZRANGE", PREFIX + "index", 0, limit - 1, "REV"]);
    if (!keys.length) return [];
    const vals: (string | null)[] = await redis(["MGET", ...keys.map(k => PREFIX + k)]);
    return vals.filter(Boolean).map(v => JSON.parse(v!));
  }
  return Object.values(readFile()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}
