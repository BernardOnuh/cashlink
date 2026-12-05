"use client";
import { useEffect, useRef, useState } from "react";
import { formatUnits, parseUnits, type Address, type Hex } from "viem";
import type { Invoice } from "@/lib/invoice";
import { CURRENCIES, short, txUrl, addrUrl } from "@/lib/config";
import { connect, hasWallet, pay, usdtBalance, pub } from "@/lib/browser-wallet";

type Step = { at: string; text: string; tx?: string };
type Settlement = { status: "processing" | "paid" | "paid_usdt" | "failed"; steps: Step[]; received?: string; rate?: string; payoutTx?: string; swapTx?: string; error?: string; from?: string } | null;

const fmt = (s: string, d = 2) => Number(s).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: Math.min(2, d) });

export default function PayClient(p: { code: string; inv: Invoice; hash: Hex; agent: string | null; tag: string; curLabel: string; initialTx: string | null }) {
  const { inv } = p;
  const c = CURRENCIES[inv.cur];
  const amount = parseUnits(inv.usd, 6);
  const [quote, setQuote] = useState<{ ok: boolean; local?: string } | null>(null);
  const [account, setAccount] = useState<Address | null>(null);
  const [bal, setBal] = useState<bigint | null>(null);
  const [tx, setTx] = useState<string | null>(p.initialTx);
  const [phase, setPhase] = useState<"idle" | "connecting" | "signing" | "confirming" | "settling" | "done">(p.initialTx ? "settling" : "idle");
  const [s, setS] = useState<Settlement>(null);
  const [err, setErr] = useState("");
  const posted = useRef(false);
  const storeKey = `cashlink:${inv.id}`;

  useEffect(() => {
    fetch(`/api/quote?cur=${inv.cur}&usd=${inv.usd}`).then(r => r.json()).then(setQuote).catch(() => {});
    if (!p.initialTx) { try { const t = localStorage.getItem(storeKey); if (t) { setTx(t); setPhase("settling"); } } catch {} }
  }, []);

  // Once a payment exists: ask the agent to settle it (idempotent), and poll progress.
  useEffect(() => {
    if (!tx) return;
    let stop = false;
    const kick = () => fetch("/api/settle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: p.code, txHash: tx }) })
      .then(r => r.json()).then(j => { if (j.error) setErr(j.error); else setS(j); }).catch(() => {});
    if (!posted.current) { posted.current = true; kick(); }
    const poll = async () => {
      while (!stop) {
        try { const j = await (await fetch(`/api/settle?tx=${tx}`)).json(); if (j) { setS(j); if (j.status !== "processing") { setPhase("done"); break; } } } catch {}
        await new Promise(r => setTimeout(r, 2500));
      }
    };
    poll();
    return () => { stop = true; };
  }, [tx]);

  async function onPay() {
    setErr("");
    try {
      if (!p.agent) throw new Error("This Cashlink agent isn’t configured yet.");
      if (!p.tag) throw new Error("The attribution tag isn’t configured yet.");
      setPhase("connecting");
      const a = account ?? (await connect());
      setAccount(a);
      const b = await usdtBalance(a);
      setBal(b);
      if (b < amount) throw new Error(`This wallet has ${formatUnits(b, 6)} USD₮; the invoice is ${inv.usd} USD₮.`);
      setPhase("signing");
      const h = await pay(a, p.agent as Address, amount, p.hash, p.tag);
      try { localStorage.setItem(storeKey, h); } catch {}
      setPhase("confirming");
      setTx(h);
      history.replaceState(null, "", `?tx=${h}`);
      await pub.waitForTransactionReceipt({ hash: h }).catch(() => {});
      setPhase("settling");
    } catch (e: any) {
      setErr(e?.shortMessage ?? e?.message ?? String(e));
      setPhase("idle");
    }
  }

  const paid = s?.status === "paid" || s?.status === "paid_usdt";
  const receiptUrl = tx ? `${typeof location !== "undefined" ? location.origin : ""}/pay/${p.code}?tx=${tx}` : "";

  return (
    <div className="grid" style={{ marginTop: 24 }}>
      <div className="card">
        <span className={`pill ${paid ? "" : s?.status === "failed" ? "bad" : "muted"}`}>{paid ? "Paid" : s?.status === "failed" ? "Needs a retry" : tx ? "Settling" : "Awaiting payment"}</span>
        <div className="sub" style={{ marginTop: 14 }}>{inv.name} is requesting</div>
        <div className="amount">${fmt(inv.usd)}</div>
        <div className="sub">paid in USD₮ on Celo{inv.memo ? <> · {inv.memo}</> : null}</div>
        <dl className="kv">
          <dt>{inv.name} receives</dt>
          <dd>{s?.received ? <b>{s.status === "paid_usdt" ? `${fmt(s.received)} USD₮` : `${c.symbol}${fmt(s.received)} ${inv.cur}`}</b>
            : quote?.ok ? <>≈ {c.symbol}{fmt(quote.local!)} {inv.cur}</> : quote ? <>USD₮ (no {inv.cur} quote right now)</> : "…"}</dd>
          <dt>Currency</dt><dd>{p.curLabel} ({inv.cur})</dd>
          <dt>Their wallet</dt><dd className="mono"><a href={addrUrl(inv.to)} target="_blank" rel="noreferrer">{short(inv.to)}</a></dd>
          {s?.rate && <><dt>Rate</dt><dd>{fmt(s.rate)} {inv.cur} per USD₮</dd></>}
        </dl>

        {!tx && (
          <>
            <button onClick={onPay} disabled={phase !== "idle" || !p.agent}>
              {phase === "connecting" ? <><span className="spin" /> Connecting wallet…</> : phase === "signing" ? <><span className="spin" /> Confirm in your wallet…</> : `Pay ${inv.usd} USD₮`}
            </button>
            {!hasWallet() && phase === "idle" && <p className="hint">Open this link in MiniPay, or in a browser with MetaMask or another Celo wallet.</p>}
            {account && bal !== null && <p className="hint">Paying from {short(account)} · balance {formatUnits(bal, 6)} USD₮</p>}
          </>
        )}
        {err && <div className="quote bad">{err}</div>}
        {s?.status === "failed" && tx && (
          <button onClick={async () => { setErr(""); setS({ ...s, status: "processing" }); setPhase("settling"); const j = await (await fetch("/api/settle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: p.code, txHash: tx }) })).json(); if (j.error) setErr(j.error); else setS(j); }}>Retry settlement</button>
        )}
        {paid && (
          <button className="ghost" onClick={() => navigator.clipboard.writeText(receiptUrl)}>Copy receipt link</button>
        )}
      </div>

      <div className="card">
        <h2>{tx ? "Settlement" : "What happens when you pay"}</h2>
        {!tx ? (
          <ul className="steps">
            <li><span className="n">1</span><div>You send {inv.usd} USD₮ to the Cashlink agent<small>The transaction is sealed to this invoice, so it can only pay {inv.name}.</small></div></li>
            <li><span className="n">2</span><div>The agent converts it on Textile FX<small>USD₮ → {inv.cur} at a firm quote from live market makers.</small></div></li>
            <li><span className="n">3</span><div>{inv.name} receives {inv.cur}<small>Directly in their wallet. You both get a receipt with every transaction linked.</small></div></li>
          </ul>
        ) : (
          <ul className="steps">
            <li><span className="n">✓</span><div>Payment sent<small><a href={txUrl(tx)} target="_blank" rel="noreferrer" className="mono">{short(tx)}</a></small></div></li>
            {s?.steps.map((st, i) => (
              <li key={i}><span className="n">{i + 1}</span><div>{st.text}{st.tx && <small><a href={txUrl(st.tx)} target="_blank" rel="noreferrer" className="mono">{short(st.tx)}</a></small>}</div></li>
            ))}
            {(!s || s.status === "processing") && <li><span className="n"><span className="spin" /></span><div>{phase === "confirming" ? "Waiting for your payment to confirm…" : "The agent is working…"}<small>Usually under a minute.</small></div></li>}
          </ul>
        )}
      </div>
    </div>
  );
}
