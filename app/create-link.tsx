"use client";
import { useEffect, useState } from "react";
import { isAddress } from "viem";
import { CURRENCIES, MIN_USD, MAX_USD, type Currency } from "@/lib/config";
import { encodeInvoice, newId, validate } from "@/lib/invoice";

type Q = { ok: boolean; local?: string; rate?: number; reason?: string } | null;
const fmt = (n: number, d = 2) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: Math.min(d, 2) });

export default function CreateLink() {
  const [name, setName] = useState("");
  const [to, setTo] = useState("");
  const [cur, setCur] = useState<Currency>("cNGN");
  const [usd, setUsd] = useState("25");
  const [memo, setMemo] = useState("");
  const [quote, setQuote] = useState<Q>(null);
  const [loading, setLoading] = useState(false);
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const n = Number(usd);
    if (!(n >= MIN_USD && n <= MAX_USD)) { setQuote(null); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      try { setQuote(await (await fetch(`/api/quote?cur=${cur}&usd=${usd}`)).json()); }
      catch { setQuote({ ok: false, reason: "quote unavailable" }); }
      finally { setLoading(false); }
    }, 400);
    return () => clearTimeout(t);
  }, [cur, usd]);

  function make() {
    setErr(""); setCopied(false);
    try {
      const inv = validate({ v: 1, id: newId(), name, to: to.trim(), cur, usd: usd.replace(/^0+(?=\d)/, ""), memo });
      setLink(`${location.origin}/pay/${encodeInvoice(inv)}`);
    } catch (e: any) { setErr(e.message); setLink(""); }
  }

  const c = CURRENCIES[cur];
  return (
    <div className="card">
      <h2>Create a payment link</h2>
      <label>Your name</label>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Alex Rivera" maxLength={60} />
      <label>Your Celo wallet (where the money lands)</label>
      <input value={to} onChange={e => setTo(e.target.value)} placeholder="0x…" spellCheck={false} className="mono" />
      {to && !isAddress(to.trim()) && <div className="hint" style={{ color: "var(--bad)" }}>That isn’t a valid wallet address.</div>}
      <div className="row">
        <div>
          <label>Amount (USD)</label>
          <input value={usd} onChange={e => setUsd(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" />
        </div>
        <div>
          <label>Receive in</label>
          <select value={cur} onChange={e => setCur(e.target.value as Currency)}>
            {Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{k} · {v.label}</option>)}
          </select>
        </div>
      </div>
      <label>What it’s for</label>
      <input value={memo} onChange={e => setMemo(e.target.value)} placeholder="Logo design, invoice #12" maxLength={140} />

      {loading ? <div className="quote"><span className="spin" /> Getting a live Textile quote…</div>
        : quote?.ok ? <div className="quote">You’d receive about<b>{c.symbol}{fmt(Number(quote.local), 2)} {cur}</b>Live Textile FX rate {fmt(quote.rate!, 2)} {cur} per USD₮. The final amount is fixed when your client pays.</div>
        : quote ? <div className="quote warn">No market maker is quoting {cur} for ${usd} right now. You can still send the link: if there’s no quote when your client pays, you get USD₮ instead.</div>
        : null}

      <button onClick={make} disabled={!name || !isAddress(to.trim())}>Create link</button>
      {err && <div className="quote bad">{err}</div>}
      {link && (
        <>
          <div className="link">{link}</div>
          <div className="row">
            <button className="ghost" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>{copied ? "Copied" : "Copy link"}</button>
            <a className="btn ghost" href={link} target="_blank" rel="noreferrer">Open it</a>
          </div>
        </>
      )}
    </div>
  );
}
