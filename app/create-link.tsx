"use client";
import { useEffect, useState } from "react";
import { isAddress } from "viem";
import { useAccount } from "wagmi";
import { useConnectModal } from "@rainbow-me/rainbowkit";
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
  const { address } = useAccount();
  const { openConnectModal } = useConnectModal();
  const [wantMine, setWantMine] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
  }, []);
  // When a wallet connects (or MiniPay auto-connects) and the field is empty, or the user asked for it, fill it in.
  useEffect(() => { if (address && (wantMine || !to)) { setTo(address); setWantMine(false); } }, [address]);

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

  function useMine() {
    if (address) setTo(address); else { setWantMine(true); openConnectModal?.(); }
  }
  async function paste() {
    try { const t = (await navigator.clipboard.readText()).trim(); const m = t.match(/0x[0-9a-fA-F]{40}/); setTo(m ? m[0] : t); } catch {}
  }
  function make() {
    setErr("");
    try {
      const inv = validate({ v: 1, id: newId(), name, to: to.trim(), cur, usd: usd.replace(/^0+(?=\d)/, ""), memo });
      setLink(`${location.origin}/pay/${encodeInvoice(inv)}`);
      setTimeout(() => document.getElementById("link-ready")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
    } catch (e: any) { setErr(e.message); }
  }
  async function copy() { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  async function share() {
    try { await navigator.share({ title: `Pay ${name.trim()} $${fmt(Number(usd))}`, text: `${name.trim()} sent you an invoice for $${fmt(Number(usd))}${memo.trim() ? ` (${memo.trim()})` : ""}. Pay in USD₮ on Celo:`, url: link }); }
    catch {}
  }

  const c = CURRENCIES[cur];
  const n = Number(usd) || 0;
  const badAddr = to.length > 0 && !isAddress(to.trim());
  const ready = !!name.trim() && isAddress(to.trim()) && n >= MIN_USD && n <= MAX_USD;
  const receives = loading ? "…" : quote?.ok ? `≈ ${c.symbol}${fmt(Number(quote.local))} ${cur}` : quote ? `$${fmt(n)} in USD₮` : "—";

  const actions = (where: "inline" | "bar") => !link ? (
    <button className="primary" onClick={make} disabled={!ready}>
      {ready ? "Create link" : !name.trim() ? "Add your name" : !isAddress(to.trim()) ? "Add your wallet" : "Check the amount"}
    </button>
  ) : (
    <div className="btn-row">
      {canShare ? <button className="primary" onClick={share}>Share link</button> : <button className="primary" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>}
      {canShare ? <button className="ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button> : <a className="btn ghost" href={link} target="_blank" rel="noreferrer">Preview</a>}
    </div>
  );

  return (
    <div className="grid has-cta">
      <div className="card">
        <div className="card-head"><h2>Create a payment link</h2><span className="sub">takes 20 seconds</span></div>

        <label htmlFor="amt">Amount to bill</label>
        <div className="money"><span>$</span><input id="amt" value={usd} onChange={e => setUsd(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" enterKeyHint="next" /></div>
        {(n < MIN_USD || n > MAX_USD) && usd && <div className="err">Between ${MIN_USD} and ${MAX_USD.toLocaleString()}.</div>}

        <label>Receive in</label>
        <div className="chips">
          {Object.entries(CURRENCIES).map(([k, v]) => (
            <button key={k} type="button" className={`chip ${cur === k ? "on" : ""}`} onClick={() => setCur(k as Currency)} aria-pressed={cur === k}>
              <span className="f">{v.flag}</span><span>{k}<small>{v.label}</small></span>
            </button>
          ))}
        </div>

        <label htmlFor="nm">Your name</label>
        <input id="nm" value={name} onChange={e => setName(e.target.value)} placeholder="Alex Rivera" maxLength={60} autoComplete="name" autoCapitalize="words" enterKeyHint="next" />

        <label htmlFor="wl">Your Celo wallet</label>
        <input id="wl" value={to} onChange={e => setTo(e.target.value)} placeholder="0x…" spellCheck={false} autoCapitalize="off" autoCorrect="off" className="mono" />
        <div className="field-actions">
          <button type="button" className="mini" onClick={paste}>Paste</button>
          <button type="button" className="mini" onClick={useMine}>{address ? "Use my wallet" : "Connect wallet"}</button>
          {isAddress(to.trim()) && <span className="sub" style={{ alignSelf: "center" }}>✓ {short(to.trim())}</span>}
        </div>
        {badAddr && <div className="err">That isn’t a valid wallet address.</div>}

        <label htmlFor="mm">What it’s for <span className="sub">(optional)</span></label>
        <input id="mm" value={memo} onChange={e => setMemo(e.target.value)} placeholder="Logo design · invoice #12" maxLength={140} enterKeyHint="done" />

        {link && (
          <div className="fade" id="link-ready">
            <div className="note" style={{ marginTop: 20 }}><b>Your link is ready.</b> Send it to your client on WhatsApp, Telegram, email or anywhere.</div>
            <div className="linkbox"><code>{link}</code></div>
          </div>
        )}
        <div className="desktop-only">{actions("inline")}</div>
        {err && <div className="note bad">{err}</div>}
      </div>

      <div className="preview-wrap" style={{ position: "sticky", top: 20 }}>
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

      <div className="sticky-cta">
        <div className="sum"><span>{link ? "Link ready" : `Bill $${fmt(n)}`}</span><span>you get <b>{receives}</b></span></div>
        {actions("bar")}
      </div>
    </div>
  );
}
