"use client";
import { useEffect, useRef, useState } from "react";
import { formatUnits, parseUnits, type Address, type Hex } from "viem";
import type { Invoice } from "@/lib/invoice";
import { CURRENCIES, short, txUrl, addrUrl } from "@/lib/config";
import { useAccount, useSendTransaction, useSwitchChain } from "wagmi";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { celo } from "wagmi/chains";
import { payData, usdtBalance, pub } from "@/lib/browser-wallet";
import { USDT } from "@/lib/config";

type Step = { at: string; text: string; tx?: string };
type Settlement = { status: "processing" | "paid" | "paid_usdt" | "failed"; steps: Step[]; received?: string; rate?: string; payoutTx?: string; swapTx?: string; error?: string; from?: string } | null;

const fmt = (s: string, d = 2) => Number(s).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: Math.min(2, d) });

export default function PayClient(p: { code: string; inv: Invoice; hash: Hex; agent: string | null; tag: string; curLabel: string; initialTx: string | null }) {
  const { inv } = p;
  const c = CURRENCIES[inv.cur];
  const amount = parseUnits(inv.usd, 6);
  const [quote, setQuote] = useState<{ ok: boolean; local?: string } | null>(null);
  const { address: account, isConnected, chainId } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { switchChainAsync } = useSwitchChain();
  const { sendTransactionAsync } = useSendTransaction();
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

  useEffect(() => { setBal(null); if (account) usdtBalance(account).then(setBal).catch(() => {}); }, [account]);

  // Once a payment exists: ask the agent to settle it (idempotent), and poll progress.
  useEffect(() => {
    if (!tx) return;
    let stop = false;
    const kick = () => fetch("/api/settle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: p.code, txHash: tx }) })
      .then(r => r.json()).then(j => { if (j.error) setErr(j.error); else setS(j); }).catch(() => {});
    if (!posted.current) { posted.current = true; kick(); }
    const poll = async () => {
      while (!stop) {
        try { const j = await (await fetch(`/api/settle?tx=${tx}`)).json(); if (j) { setS(j); if (j.status !== "processing") { setPhase("done"); if (j.status !== "failed" && innerWidth < 640) scrollTo({ top: 0, behavior: "smooth" }); break; } } } catch {}
        await new Promise(r => setTimeout(r, 2500));
      }
    };
    poll();
    return () => { stop = true; };
  }, [tx]);

  async function onPay() {
    setErr("");
    try {
      if (!isConnected || !account) { openConnectModal?.(); return; }
      if (!p.agent) throw new Error("This Cashlink agent isn’t configured yet.");
      if (!p.tag) throw new Error("The attribution tag isn’t configured yet.");
      setPhase("connecting");
      if (chainId !== celo.id) await switchChainAsync({ chainId: celo.id });
      const b = await usdtBalance(account);
      setBal(b);
      if (b < amount) throw new Error(`This wallet has ${formatUnits(b, 6)} USD₮; the invoice is ${inv.usd} USD₮.`);
      setPhase("signing");
      const h = await sendTransactionAsync({ to: USDT, data: payData(p.agent as Address, amount, p.hash, p.tag), chainId: celo.id });
      try { localStorage.setItem(storeKey, h); } catch {}
      setPhase("confirming");
      setTx(h);
      if (innerWidth < 640) setTimeout(() => document.getElementById("progress")?.scrollIntoView({ behavior: "smooth" }), 150);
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

  const statusPill = paid ? <span className="pill dot" style={{ background: "var(--lime)", color: "#11231b" }}>Paid</span>
    : s?.status === "failed" ? <span className="pill bad dot">Needs a retry</span>
    : tx ? <span className="pill muted"><span className="spin" style={{ width: 10, height: 10 }} />Settling</span>
    : <span className="pill muted dot">Awaiting payment</span>;
  const first = inv.name.split(" ")[0];
  const retry = async () => { setErr(""); setS({ ...s!, status: "processing" }); setPhase("settling"); const j = await (await fetch("/api/settle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: p.code, txHash: tx }) })).json(); if (j.error) setErr(j.error); else setS(j); };

  const payButton = (
    <>
      <button className="primary" onClick={onPay} disabled={phase !== "idle" || !p.agent}>
        {!isConnected ? "Choose a wallet to pay" : phase === "connecting" ? <><span className="spin" /> Switching to Celo…</> : phase === "signing" ? <><span className="spin" /> Confirm in your wallet…</> : `Pay $${fmt(inv.usd)} with USD₮`}
      </button>
      <p className="sub" style={{ textAlign: "center", margin: "10px 0 0", fontSize: 13 }}>
        {account && bal !== null ? `From ${short(account)} · balance ${fmt(formatUnits(bal, 6))} USD₮` : "MiniPay, Valora, MetaMask, Trust, OKX and more via WalletConnect"}
      </p>
    </>
  );

  return (
    <div className={`grid ${!tx ? "has-cta" : ""}`} style={{ marginTop: 8 }}>
      {!tx && <div className="sticky-cta">{payButton}</div>}
      <div className="receipt fade">
        <div className="band"><b><img src="/icon.svg" width={18} height={18} alt="" style={{ borderRadius: 5 }} />Cashlink</b>{statusPill}</div>
        <div className="body">
          {paid && <div className="stamp">PAID</div>}
          <div className="who"><b>{inv.name}</b> is requesting</div>
          <div className="big">${fmt(inv.usd)}<small>USD₮</small></div>
          {inv.memo && <div className="sub">{inv.memo}</div>}

          <div className={`convert ${!s?.received && quote && !quote.ok ? "warn" : ""}`}>
            <span className="f">{s?.status === "paid_usdt" ? "💵" : c.flag}</span>
            <div>
              <div className="l">{paid ? `${first} received` : `${first} receives`}</div>
              <div className="v">
                {s?.received ? (s.status === "paid_usdt" ? `${fmt(s.received)} USD₮` : <>{c.symbol}{fmt(s.received)} <span style={{ fontSize: 14 }}>{inv.cur}</span></>)
                  : quote?.ok ? <>≈ {c.symbol}{fmt(quote.local!)} <span style={{ fontSize: 14 }}>{inv.cur}</span></> : quote ? "USD₮" : <span className="spin" />}
              </div>
              <div className="l">{s?.rate ? `Textile FX · ${fmt(s.rate)} ${inv.cur} per $1` : quote?.ok ? "Live Textile FX quote, fixed when you pay" : quote ? `No ${inv.cur} quote right now, pays out in USD₮` : "Fetching a live quote…"}</div>
            </div>
          </div>

          <div className="perf" />
          <dl className="kv">
            <dt>Paid to</dt><dd className="mono"><a href={addrUrl(inv.to)} target="_blank" rel="noreferrer">{short(inv.to)}</a></dd>
            <dt>Currency</dt><dd>{p.curLabel}</dd>
            <dt>Network</dt><dd>Celo</dd>
            {s?.from && <><dt>Paid by</dt><dd className="mono">{short(s.from)}</dd></>}
          </dl>

          {!tx && <div className="desktop-only">{payButton}</div>}
          {paid && (
            <div className="success fade" style={{ marginTop: 22 }}>
              <div className="check">✓</div>
              <b style={{ fontSize: 18 }}>{first} has been paid</b>
              <div className="sub">The money is in their wallet. Keep this page as your receipt.</div>
            </div>
          )}
          {err && <div className="note bad">{err}</div>}
          {s?.status === "failed" && tx && <button className="primary" onClick={retry}>Retry settlement</button>}
          {paid && <button className="ghost" onClick={() => navigator.clipboard.writeText(receiptUrl)}>Copy receipt link</button>}
        </div>
      </div>

      <div className="card fade" id="progress" style={{ scrollMarginTop: 80 }}>
        <h2>{tx ? "Settlement" : "What happens when you pay"}</h2>
        <p className="sub" style={{ margin: 0 }}>{tx ? "Every step is a transaction on Celo you can open." : "About a minute, start to finish."}</p>
        {!tx ? (
          <ul className="steps">
            <li><span className="n">1</span><div><b>You send ${fmt(inv.usd)} USD₮</b><small>Sealed to this invoice, so it can only ever pay {inv.name}.</small></div></li>
            <li><span className="n">2</span><div><b>The agent converts on Textile FX</b><small>USD₮ → {inv.cur} at a firm quote from live market makers.</small></div></li>
            <li><span className="n">3</span><div><b>{first} receives {inv.cur}</b><small>Straight to their wallet. This page becomes your receipt.</small></div></li>
          </ul>
        ) : (
          <ul className="steps">
            {(s?.steps.length ? s.steps : [{ at: "", text: "Payment sent", tx }]).map((st, i) => (
              <li key={i} className="done"><span className="n">✓</span><div><b>{st.text}</b>{st.tx && <small><a href={txUrl(st.tx)} target="_blank" rel="noreferrer" className="mono">{short(st.tx)} ↗</a></small>}</div></li>
            ))}
            {(!s || s.status === "processing") && <li><span className="n"><span className="spin" /></span><div><b>{phase === "confirming" ? "Confirming your payment…" : "The agent is working…"}</b><small>Usually under a minute.</small></div></li>}
          </ul>
        )}
      </div>
    </div>
  );
}
