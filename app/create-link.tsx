"use client";
import { useEffect, useState } from "react";
import { isAddress } from "viem";
import { CURRENCIES, MIN_USD, MAX_USD, short, type Currency } from "@/lib/config";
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
    }, 350);
    return () => clearTimeout(t);
  }, [cur, usd]);

  useEffect(() => { setLink(""); setCopied(false); }, [name, to, cur, usd, memo]);

  function make() {
    setErr("");
    try {
      const inv = validate({ v: 1, id: newId(), name, to: to.trim(), cur, usd: usd.replace(/^0+(?=\d)/, ""), memo });
      setLink(`${location.origin}/pay/${encodeInvoice(inv)}`);
    } catch (e: any) { setErr(e.message); }
  }

  const c = CURRENCIES[cur];
  const n = Number(usd) || 0;
  const badAddr = to.length > 0 && !isAddress(to.trim());

  return (
    <div className="grid">
      <div className="card">
        <div className="card-head"><h2>Create a payment link</h2><span className="sub">takes 20 seconds</span></div>

        <label>Amount to bill</label>
        <div className="money"><span>$</span><input value={usd} onChange={e => setUsd(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" aria-label="Amount in US dollars" /></div>
        {(n < MIN_USD || n > MAX_USD) && usd && <div className="err">Between ${MIN_USD} and ${MAX_USD.toLocaleString()}.</div>}

        <label>Receive in</label>
        <div className="chips">
          {Object.entries(CURRENCIES).map(([k, v]) => (
            <button key={k} type="button" className={`chip ${cur === k ? "on" : ""}`} onClick={() => setCur(k as Currency)}>
              <span className="f">{v.flag}</span><span>{k}<small>{v.label}</small></span>
            </button>
          ))}
        </div>

        <label>Your name</label>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Alex Rivera" maxLength={60} />

        <label>Your Celo wallet</label>
        <input value={to} onChange={e => setTo(e.target.value)} placeholder="0x… (MiniPay, Valora, MetaMask)" spellCheck={false} className="mono" />
        {badAddr && <div className="err">That isn’t a valid wallet address.</div>}

        <label>What it’s for <span className="sub">(optional)</span></label>
        <input value={memo} onChange={e => setMemo(e.target.value)} placeholder="Logo design · invoice #12" maxLength={140} />

        {!link ? (
          <button className="primary" onClick={make} disabled={!name.trim() || !isAddress(to.trim()) || n < MIN_USD || n > MAX_USD}>Create link</button>
        ) : (
          <div className="fade">
            <div className="linkbox"><code>{link}</code></div>
            <div className="btn-row">
              <button className="primary" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>{copied ? "Copied ✓" : "Copy link"}</button>
              <a className="btn ghost" href={link} target="_blank" rel="noreferrer">Preview</a>
            </div>
          </div>
        )}
        {err && <div className="note bad">{err}</div>}
      </div>

      <div style={{ position: "sticky", top: 20 }}>
        <div className="sub" style={{ margin: "0 0 10px 4px" }}>What your client will see</div>
        <div className="receipt">
          <div className="band"><b><img src="/icon.svg" width={18} height={18} alt="" style={{ borderRadius: 5 }} />Cashlink</b><span>Invoice</span></div>
          <div className="body">
            <div className="who"><b>{name.trim() || "Your name"}</b> is requesting</div>
            <div className="big">${fmt(n)}<small>USD₮</small></div>
            <div className="sub">{memo.trim() || "What it’s for"}</div>

            <div className={`convert ${quote && !quote.ok && !loading ? "warn" : ""}`}>
              <span className="f">{c.flag}</span>
              <div>
                <div className="l">{name.trim() ? `${name.trim().split(" ")[0]} receives` : "You receive"}</div>
                <div className="v">
                  {loading ? <span className="spin" /> : quote?.ok ? <>≈ {c.symbol}{fmt(Number(quote.local))}</> : quote ? "USD₮" : "—"}
                  <span style={{ fontSize: 14, fontWeight: 600, marginLeft: 6 }}>{quote?.ok || loading ? cur : ""}</span>
                </div>
                <div className="l">{quote?.ok ? `Live Textile FX · ${fmt(quote.rate!)} ${cur} per $1` : quote && !loading ? `No ${cur} quote right now, so this pays out in USD₮` : "Fetching a live quote…"}</div>
              </div>
            </div>

            <div className="perf" />
            <dl className="kv">
              <dt>Paid to</dt><dd className="mono">{isAddress(to.trim()) ? short(to.trim()) : "0x…"}</dd>
              <dt>Currency</dt><dd>{c.label}</dd>
              <dt>Network</dt><dd>Celo</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
