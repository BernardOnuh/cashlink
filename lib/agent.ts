// The Cashlink agent. Server only: holds the agent key.
// settle(): verify the client's USD₮ payment -> convert on Textile FX -> pay the freelancer in their local stablecoin.
// Every transaction the agent sends carries the ERC-8021 attribution tag (withAttribution).
import "server-only";
import { randomBytes } from "node:crypto";
import { createPublicClient, createWalletClient, erc20Abi, formatUnits, http, maxUint256, parseEventLogs, parseUnits, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";
import { CHAIN_ID, CURRENCIES, RPC, TEXTILE_API, USDT } from "./config";
import { decodeInvoice, invoiceHash } from "./invoice";
import * as store from "./store";

export const pub = createPublicClient({ chain: celo, transport: http(process.env.CELO_RPC || RPC) });

export function attributionCode(): string {
  const c = process.env.ATTRIBUTION_CODE?.trim() || process.env.NEXT_PUBLIC_ATTRIBUTION_CODE?.trim();
  if (!c) throw new Error("ATTRIBUTION_CODE is not set. Refusing to send untagged mainnet transactions.");
  return c;
}

function account() {
  const k = process.env.AGENT_KEY;
  if (!k) throw new Error("AGENT_KEY is not set (run npm run wallet)");
  return privateKeyToAccount(k as Hex);
}
export const agentAddress = (): Address => account().address;
const wallet = () => createWalletClient({ account: account(), chain: celo, transport: http(process.env.CELO_RPC || RPC) }).extend(withAttribution(attributionCode()));

// ---------- Textile FX (keyless RFQ) ----------
async function textile(path: string, body: unknown, headers: Record<string, string> = {}) {
  const r = await fetch(`${TEXTILE_API}${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(75_000), cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Textile ${path} ${r.status}: ${JSON.stringify(j.error ?? j).slice(0, 300)}`);
  return j.data;
}

/** Indicative quote, no wallet needed. */
export async function preview(buyToken: Address, sellAmount: bigint): Promise<{ ok: true; buyAmount: bigint } | { ok: false; reason: string }> {
  const d = await textile("/rfq/preview", { chainId: CHAIN_ID, sellToken: USDT, buyToken, sellAmount: sellAmount.toString() });
  return d.status === "preview" ? { ok: true, buyAmount: BigInt(d.buyAmount) } : { ok: false, reason: d.reason ?? "no quote" };
}

async function takerProof() {
  const w = wallet();
  const nonce = ("0x" + randomBytes(32).toString("hex")) as Hex;
  const issuedAt = BigInt(Date.now());
  const signature = await w.signTypedData({
    domain: { name: "Textile Taker Control", version: "1", chainId: CHAIN_ID },
    types: { TakerControl: [{ name: "taker", type: "address" }, { name: "chainId", type: "uint256" }, { name: "nonce", type: "bytes32" }, { name: "issuedAt", type: "uint256" }] },
    primaryType: "TakerControl",
    message: { taker: w.account.address, chainId: BigInt(CHAIN_ID), nonce, issuedAt },
  });
  return { nonce, issuedAt: Number(issuedAt), signature };
}

type Tx = { to: Address; data: Hex; value?: string };
type Quote = { rfqId: string; claimToken: string; quote: { takerPays: string; buyAmount: string; spender: Address; expiresAt: string }; transactions: { swap: Tx } };

async function firmQuote(buyToken: Address, sellAmount: bigint, tries = 4): Promise<Quote | null> {
  for (let i = 0; i < tries; i++) {
    const d = await textile("/rfq/request", { chainId: CHAIN_ID, sellToken: USDT, buyToken, sellAmount: sellAmount.toString(), taker: agentAddress(), takerProof: await takerProof() });
    if (d.status !== "no_quote") return d as Quote;
    await new Promise(r => setTimeout(r, 3000));
  }
  return null;
}

/** Sell exactly `sellAmount` USD₮ for `buyToken`. Returns null when no maker quotes. */
async function convert(buyToken: Address, sellAmount: bigint, log: (t: string, tx?: string) => Promise<void>) {
  const q = await firmQuote(buyToken, sellAmount);
  if (!q) return null;
  const w = wallet();
  const me = w.account.address;
  const { spender, takerPays, expiresAt } = q.quote;
  const allowance = await pub.readContract({ address: USDT, abi: erc20Abi, functionName: "allowance", args: [me, spender] });
  if (allowance < BigInt(takerPays)) {
    const h = await w.writeContract({ address: USDT, abi: erc20Abi, functionName: "approve", args: [spender, maxUint256] });
    await pub.waitForTransactionReceipt({ hash: h });
    await log("Approved Textile FX to sell USD₮", h);
  }
  if (Date.now() >= Date.parse(expiresAt)) throw new Error("Textile quote expired before the swap");
  const s = q.transactions.swap;
  const swapTx = await w.sendTransaction({ to: s.to, data: s.data, value: BigInt(s.value ?? 0) });
  const rcpt = await pub.waitForTransactionReceipt({ hash: swapTx });
  if (rcpt.status !== "success") throw new Error(`swap reverted: ${swapTx}`);
  textile(`/rfq/${q.rfqId}/submit`, { txHash: swapTx }, { "X-Rfq-Claim": q.claimToken }).catch(() => {});
  // what this swap delivered to the agent (from the receipt, not a balance diff, so parallel settlements can't mix)
  const received = parseEventLogs({ abi: erc20Abi, eventName: "Transfer", logs: rcpt.logs })
    .filter(l => l.address.toLowerCase() === buyToken.toLowerCase() && l.args.to.toLowerCase() === me.toLowerCase())
    .reduce((a, l) => a + l.args.value, 0n);
  if (received === 0n) throw new Error(`swap delivered nothing: ${swapTx}`);
  return { swapTx, received };
}

// ---------- Settlement ----------
const nice = (x: string) => Number(x).toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });

/** The payment must be a successful USD₮ transfer of exactly the invoice amount to the agent, carrying this invoice's hash. Returns the payer. */
async function verifyPayment(inv: ReturnType<typeof decodeInvoice>, paymentTx: Hex, amount: bigint): Promise<string> {
  const rcpt = await pub.waitForTransactionReceipt({ hash: paymentTx, timeout: 90_000 });
  if (rcpt.status !== "success") throw new Error("the payment transaction failed");
  const txn = await pub.getTransaction({ hash: paymentTx });
  if (txn.to?.toLowerCase() !== USDT.toLowerCase()) throw new Error("not a USD₮ transfer");
  if (!txn.input.toLowerCase().includes(invoiceHash(inv).slice(2).toLowerCase())) throw new Error("this payment was not made for this invoice");
  const me = agentAddress().toLowerCase();
  const paid = parseEventLogs({ abi: erc20Abi, eventName: "Transfer", logs: rcpt.logs })
    .find(l => l.address.toLowerCase() === USDT.toLowerCase() && l.args.to.toLowerCase() === me && l.args.value === amount);
  if (!paid) throw new Error(`no transfer of ${inv.usd} USD₮ to the agent in this transaction`);
  return paid.args.from;
}

export async function settle(code: string, paymentTx: Hex): Promise<store.Settlement> {
  const inv = decodeInvoice(code);
  const cur = CURRENCIES[inv.cur];
  const amount = parseUnits(inv.usd, 6);
  const now = new Date().toISOString();
  const fresh: store.Settlement = { paymentTx: paymentTx.toLowerCase(), invoiceId: inv.id, name: inv.name, to: inv.to, cur: inv.cur, usd: inv.usd, memo: inv.memo, status: "processing", steps: [], createdAt: now, updatedAt: now };

  // 1. Verify the payment before anything is recorded, so junk requests leave no trace.
  const prior = await store.get(paymentTx);
  if (prior && prior.invoiceId !== inv.id) throw new Error("this payment belongs to a different invoice");
  if (!prior?.from) {
    fresh.from = await verifyPayment(inv, paymentTx, amount);
    fresh.steps.push({ at: new Date().toISOString(), text: `Received ${inv.usd} USD₮ from the client`, tx: paymentTx });
  }

  const { ok, existing } = await store.claim(paymentTx, fresh);
  if (!ok) return existing!;
  const rec: store.Settlement = existing ? { ...existing, status: "processing", error: undefined } : fresh;
  const log = async (text: string, tx?: string) => { rec.steps.push({ at: new Date().toISOString(), text, tx }); await store.put(rec); };

  try {
    // 2. Convert on Textile FX
    const fx = rec.swapTx && rec.receivedRaw ? { swapTx: rec.swapTx, received: BigInt(rec.receivedRaw), reused: true } : await convert(cur.token, amount, log);
    const w = wallet();
    if (fx) {
      if (!("reused" in fx)) {
        rec.swapTx = fx.swapTx;
        rec.receivedRaw = fx.received.toString();
        rec.received = formatUnits(fx.received, cur.decimals);
        rec.rate = (Number(rec.received) / Number(inv.usd)).toFixed(cur.decimals > 2 ? 4 : 2);
        await log(`Converted on Textile FX: ${inv.usd} USD₮ → ${nice(rec.received!)} ${inv.cur}`, fx.swapTx);
      }
      // 3. Pay the freelancer
      const h = await w.writeContract({ address: cur.token, abi: erc20Abi, functionName: "transfer", args: [inv.to, fx.received] });
      const r = await pub.waitForTransactionReceipt({ hash: h });
      if (r.status !== "success") throw new Error(`payout reverted: ${h}`);
      rec.payoutTx = h; rec.status = "paid";
      await log(`Paid ${nice(rec.received!)} ${inv.cur} to ${inv.name}`, h);
    } else {
      // No maker for this corridor right now: the freelancer still gets paid, in dollars.
      const h = await w.writeContract({ address: USDT, abi: erc20Abi, functionName: "transfer", args: [inv.to, amount] });
      const r = await pub.waitForTransactionReceipt({ hash: h });
      if (r.status !== "success") throw new Error(`payout reverted: ${h}`);
      rec.payoutTx = h; rec.status = "paid_usdt"; rec.received = inv.usd;
      await log(`No ${inv.cur} liquidity on Textile right now, so paid ${inv.usd} USD₮ to ${inv.name} instead`, h);
    }
  } catch (e: any) {
    rec.status = "failed";
    rec.error = String(e?.shortMessage ?? e?.message ?? e).slice(0, 400);
    await log(`Stopped: ${rec.error}. The client's payment is held by the agent; retrying finishes the settlement.`);
  } finally {
    await store.release(paymentTx);
  }
  return rec;
}
