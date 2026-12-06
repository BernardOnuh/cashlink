import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Bg, Browser, Caption, Phone, Ring, SampleBadge, StepTag } from "./components";
import { C, E, fio, ip, MONO, SANS, SERIF, SERIF_I, SHOTS, sp, useT } from "./lib";

const R = SHOTS.rects ?? {};
const ctr = (r: any) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const RECEIVED = Number(SHOTS.received ?? 364000).toLocaleString("en-US", { maximumFractionDigits: 0 });
const FLAGS = ["🇳🇬", "🇧🇷", "🇲🇽", "🇨🇴", "🇦🇷", "🇮🇩"];

// ---------- 1. Hook ----------
export const Hook: React.FC = () => {
  const t = useT();
  const line = (at: number, text: React.ReactNode, size = 112, color = "#eef3ee", italic = false) => {
    const e = sp(t, at, { damping: 18 });
    return <div style={{ fontFamily: italic ? SERIF_I : SERIF, fontSize: size, lineHeight: 1.04, color, letterSpacing: "-0.03em", opacity: e, transform: `translateY(${(1 - e) * 30}px)` }}>{text}</div>;
  };
  const out = ip(t, [5.9, 6.5], [1, 0], E.inOut);
  return (
    <AbsoluteFill>
      <Bg dark />
      <AbsoluteFill style={{ padding: "0 200px", justifyContent: "center", opacity: out }}>
        {line(0.3, "You did the work.")}
        {line(1.5, "Your client pays in dollars.")}
        {line(2.8, "You spend your own currency.", 112, "#3fd18b", true)}
        <div style={{ display: "flex", gap: 26, marginTop: 34 }}>
          {FLAGS.map((f, i) => { const e = sp(t, 3.4 + i * 0.12, { damping: 10, stiffness: 180 }); return <span key={f} style={{ fontSize: 72, transform: `scale(${e})`, display: "inline-block" }}>{f}</span>; })}
        </div>
        <div style={{ marginTop: 36, fontFamily: SANS, fontSize: 34, color: "#8a9a91", opacity: ip(t, [4.5, 5.0], [0, 1]) }}>
          Getting from one to the other shouldn’t take days, or a slice of every invoice.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- 2. Brand ----------
export const Brand: React.FC = () => {
  const t = useT();
  const logo = sp(t, 0.15, { damping: 11, stiffness: 140 });
  const word = sp(t, 0.5);
  const tag1 = sp(t, 1.2), tag2 = sp(t, 1.7);
  const out = ip(t, [5, 5.5], [1, 0], E.inOut);
  return (
    <AbsoluteFill>
      <Bg />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: out }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Img src={staticFile("icon.svg")} style={{ width: 120, height: 120, borderRadius: 30, transform: `scale(${logo}) rotate(${(1 - logo) * -90}deg)` }} />
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 112, color: C.ink, letterSpacing: "-0.045em", opacity: word, transform: `translateX(${(1 - word) * -30}px)` }}>Cashlink</span>
        </div>
        <div style={{ marginTop: 40, textAlign: "center" }}>
          <div style={{ fontFamily: SERIF, fontSize: 78, color: C.ink, letterSpacing: "-0.03em", opacity: tag1, transform: `translateY(${(1 - tag1) * 20}px)` }}>Bill in dollars.</div>
          <div style={{ fontFamily: SERIF_I, fontSize: 78, color: C.accent, letterSpacing: "-0.03em", opacity: tag2, transform: `translateY(${(1 - tag2) * 20}px)` }}>Get paid in your own currency.</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- 3. Create a link ----------
export const Create: React.FC = () => {
  const t = useT();
  const full = { x: 720, y: 450, s: 1 };
  const pv = R.previewReceipt ? ctr(R.previewReceipt) : { x: 990, y: 510 };
  const ch = R.chips ? ctr(R.chips) : { x: 450, y: 510 };
  const lb = R.linkbox ? ctr(R.linkbox) : { x: 450, y: 800 };
  const out = ip(t, [12.5, 13], [1, 0], E.inOut);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Bg />
      <StepTag t={t} n="1" text="The freelancer makes a link" />
      <Browser t={t} url="cashlink.app" y={110}
        shots={[{ src: "home.png", from: 0 }, { src: "home-filled.png", from: 2.6 }, { src: "home-link.png", from: 8.4 }]}
        cam={[{ t: 0, ...full }, { t: 2.6, ...full }, { t: 3.6, x: ch.x, y: ch.y, s: 1.35 }, { t: 5.2, x: ch.x, y: ch.y, s: 1.35 }, { t: 6.2, x: pv.x, y: pv.y, s: 1.4 }, { t: 8.2, x: pv.x, y: pv.y, s: 1.4 }, { t: 8.8, ...full }, { t: 9.6, x: lb.x, y: lb.y, s: 1.5 }]}>
        <Ring t={t} at={3.7} until={5.3} r={R.chips} />
        <Ring t={t} at={6.3} until={8.2} r={R.previewReceipt} pad={4} />
      </Browser>
      <Caption t={t} at={3.0} until={5.6} x={1130} y={150} w={620}>Amount in dollars, the currency they want, their wallet.</Caption>
      <Caption t={t} at={5.9} until={8.3} x={180} y={730} w={640}>The preview shows a live Textile FX quote: <b style={{ color: C.lime }}>$250 ≈ ₦{Number(SHOTS.received ?? 0) ? RECEIVED : "364,000"}</b>.</Caption>
      <Caption t={t} at={9.8} until={12.6} x={1130} y={760} w={620}>One link. No sign-up: the invoice lives inside it. Share it on WhatsApp, Telegram, email.</Caption>
    </AbsoluteFill>
  );
};

// ---------- 4. Client pays ----------
export const Pay: React.FC = () => {
  const t = useT();
  const full = { x: 720, y: 450, s: 1 };
  const rc = R.payReceipt ? ctr(R.payReceipt) : { x: 420, y: 500 };
  const out = ip(t, [10.3, 10.8], [1, 0], E.inOut);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Bg />
      <StepTag t={t} n="2" text="The client pays in USD₮" />
      <Browser t={t} url="cashlink.app/pay/eyJ2IjoxLCJpZCI6…" y={110}
        shots={[{ src: "pay.png", from: 0 }, { src: "pay-wallets.png", from: 4.6 }]}
        cam={[{ t: 0, ...full }, { t: 0.6, ...full }, { t: 1.6, x: rc.x, y: rc.y - 40, s: 1.3 }, { t: 4.2, x: rc.x, y: rc.y - 40, s: 1.3 }, { t: 4.9, ...full }, { t: 6.4, x: 760, y: 560, s: 1.25 }]} />
      <Caption t={t} at={1.4} until={4.4} x={1130} y={220} w={620}>They see who they’re paying and exactly what arrives on the other side.</Caption>
      <Caption t={t} at={5.4} until={10.4} x={180} y={770} w={760}>Any wallet: MiniPay, Valora, MetaMask, Trust, OKX, or hundreds more over WalletConnect. One USD₮ transfer, sealed to this invoice.</Caption>
    </AbsoluteFill>
  );
};

// ---------- 5. The agent settles (diagram) ----------
const Node: React.FC<{ x: number; y: number; title: string; sub: string; icon: React.ReactNode; on: number; glow?: number }> = ({ x, y, title, sub, icon, on, glow = 0 }) => (
  <div style={{ position: "absolute", left: x - 150, top: y - 130, width: 300, textAlign: "center", opacity: on, transform: `translateY(${(1 - on) * 30}px)` }}>
    <div style={{ width: 150, height: 150, margin: "0 auto", borderRadius: 40, background: C.card, border: `1px solid ${C.line}`, display: "grid", placeItems: "center", fontSize: 70,
      boxShadow: `0 30px 60px -24px rgba(17,35,27,0.35), 0 0 0 ${glow * 12}px rgba(14,138,89,${0.18 * glow})` }}>{icon}</div>
    <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, color: C.ink, marginTop: 22, letterSpacing: "-0.02em" }}>{title}</div>
    <div style={{ fontFamily: SANS, fontSize: 21, color: C.muted, marginTop: 4 }}>{sub}</div>
  </div>
);

export const Settle: React.FC = () => {
  const t = useT();
  const Y = 470, xs = [260, 740, 1180, 1660];
  const seg = [[1.2, 2.5], [3.9, 5.1], [6.3, 7.5]];
  const coin = (i: number, label: string, bg: string, fg: string) => {
    const [a, b] = seg[i];
    if (t < a - 0.05 || t > b + 0.5) return null;
    const k = ip(t, [a, b], [0, 1], E.inOut);
    const x = xs[i] + 100 + (xs[i + 1] - xs[i] - 200) * k;
    const pop = sp(t, a, { damping: 10, stiffness: 200 }) * ip(t, [b + 0.15, b + 0.5], [1, 0]);
    return <div style={{ position: "absolute", left: x - 70, top: Y - 115 - Math.sin(k * Math.PI) * 40, padding: "12px 20px", borderRadius: 999, background: bg, color: fg, fontFamily: SANS, fontWeight: 800, fontSize: 26, transform: `scale(${pop})`, whiteSpace: "nowrap", boxShadow: "0 16px 30px -12px rgba(0,0,0,0.35)" }}>{label}</div>;
  };
  const tx = (i: number, text: string) => {
    const [, b] = seg[i];
    const e = sp(t, b + 0.1);
    return <div style={{ position: "absolute", left: (xs[i] + xs[i + 1]) / 2 - 170, top: Y + 150, width: 340, textAlign: "center", opacity: e, transform: `translateY(${(1 - e) * 16}px)` }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 16px", borderRadius: 14, background: C.ink, color: "#eef3ee", fontFamily: MONO, fontSize: 19 }}>
        <span style={{ color: C.lime }}>tx {i + 1}</span>{text}
      </div>
      <div style={{ fontFamily: SANS, fontSize: 17, color: C.muted, marginTop: 8 }}>ERC-8021 attribution tag</div>
    </div>;
  };
  const check = (at: number, text: string, i: number) => { const e = sp(t, at); return <div key={text} style={{ opacity: e, transform: `translateX(${(1 - e) * -10}px)`, fontFamily: SANS, fontSize: 20, color: C.ink2, marginTop: 6 }}><span style={{ color: C.accent2, fontWeight: 800 }}>✓</span> {text}</div>; };
  const line = (i: number) => {
    const [a, b] = seg[i];
    const k = ip(t, [a - 0.4, b], [0, 1], E.inOut);
    return <div style={{ position: "absolute", left: xs[i] + 100, top: Y - 58, width: (xs[i + 1] - xs[i] - 200), height: 4, borderRadius: 2, background: C.line }}>
      <div style={{ width: `${k * 100}%`, height: 4, borderRadius: 2, background: C.accent2 }} />
    </div>;
  };
  const fx = ip(t, [5.1, 5.9], [0, 1]);
  const done = sp(t, 10.0);
  const out = ip(t, [13.5, 14], [1, 0], E.inOut);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Bg />
      <SampleBadge t={t} />
      <StepTag t={t} n="3" text="The Cashlink agent settles it" x={160} y={60} />
      {[0, 1, 2].map(line)}
      <Node x={xs[0]} y={Y} on={sp(t, 0.3)} icon="👛" title="Client wallet" sub="pays $250 USD₮" />
      <Node x={xs[1]} y={Y} on={sp(t, 0.45)} glow={ip(t, [2.5, 2.8], [0, 1]) * ip(t, [3.6, 4.0], [1, 0])} icon={<Img src={staticFile("icon.svg")} style={{ width: 84, height: 84, borderRadius: 22 }} />} title="Cashlink agent" sub="ERC-8004 identity" />
      <Node x={xs[2]} y={Y} on={sp(t, 0.6)} glow={fx * ip(t, [5.9, 6.3], [1, 0])} icon="⇄" title="Textile FX" sub="firm quote, live makers" />
      <Node x={xs[3]} y={Y} on={sp(t, 0.75)} glow={ip(t, [7.5, 7.8], [0, 1])} icon="🇳🇬" title="Alex Rivera" sub="freelancer’s wallet" />
      {coin(0, "$250 USD₮", C.card, C.ink)}
      {coin(1, "$250 USD₮", C.card, C.ink)}
      {coin(2, `₦${RECEIVED}`, C.lime, C.ink)}
      <div style={{ position: "absolute", left: xs[1] - 150, top: Y + 150, width: 300, display: t > 2.4 && t < 3.9 ? "block" : "none" }} />
      {tx(0, "payment")}
      {tx(1, "Textile swap")}
      {tx(2, "payout")}
      <div style={{ position: "absolute", left: xs[1] - 140, top: Y - 290, width: 300, opacity: ip(t, [2.5, 2.8], [0, 1]) * ip(t, [3.7, 4.0], [1, 0]) }}>
        <div style={{ padding: "14px 18px", borderRadius: 16, background: C.card, border: `1px solid ${C.line}`, boxShadow: "0 20px 40px -20px rgba(17,35,27,0.35)" }}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 20, color: C.ink }}>Verifies the payment</div>
          {check(2.6, "exact amount, USD₮", 0)}
          {check(2.8, "sealed to this invoice", 1)}
          {check(3.0, "settled only once", 2)}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, textAlign: "center", opacity: done, transform: `translateY(${(1 - done) * 20}px)` }}>
        <span style={{ fontFamily: SERIF, fontSize: 64, color: C.ink, letterSpacing: "-0.02em" }}>Three transactions on Celo. </span>
        <span style={{ fontFamily: SERIF_I, fontSize: 64, color: C.accent, letterSpacing: "-0.02em" }}>About a minute.</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 6. Paid ----------
export const Paid: React.FC = () => {
  const t = useT();
  const rc = R.paidReceipt ? ctr(R.paidReceipt) : { x: 420, y: 480 };
  const ph = sp(t, 1.4, { damping: 16 });
  const out = ip(t, [7.5, 8], [1, 0], E.inOut);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Bg />
      <SampleBadge t={t} />
      <Browser t={t} url="cashlink.app/pay/…?tx=0x…" width={1180} x={110} y={150}
        shots={[{ src: "pay-settling.png", from: 0 }, { src: "pay-paid.png", from: 0.9 }]}
        cam={[{ t: 0, x: 720, y: 450, s: 1 }, { t: 1.2, x: 720, y: 450, s: 1 }, { t: 2.6, x: rc.x, y: rc.y, s: 1.25 }]} />
      <Phone src="m-paid.png" height={830} style={{ left: 1380 + (1 - ph) * 500, top: 120, transform: `rotate(${(1 - ph) * 8}deg)` }} />
      <div style={{ position: "absolute", left: 110, top: 52, fontFamily: SERIF, fontSize: 72, color: C.ink, letterSpacing: "-0.03em", opacity: sp(t, 0.3) }}>
        Paid. <span style={{ fontFamily: SERIF_I, color: C.accent }}>₦{RECEIVED} in Alex’s wallet.</span>
      </div>
      <Caption t={t} at={3.2} until={7.6} x={150} y={830} w={760}>The payment page becomes the receipt: every step linked to its transaction on Celo.</Caption>
    </AbsoluteFill>
  );
};

// ---------- 7. Activity ----------
export const Activity: React.FC = () => {
  const t = useT();
  const out = ip(t, [5.5, 6], [1, 0], E.inOut);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Bg />
      <SampleBadge t={t} />
      <div style={{ position: "absolute", left: 260, top: 40, fontFamily: SANS, fontWeight: 700, fontSize: 30, color: C.ink, opacity: sp(t, 0.2) }}>Every settlement, public and verifiable</div>
      <Browser t={t} url="cashlink.app/activity" y={110} cam={[{ t: 0, x: 720, y: 450, s: 1 }, { t: 1.2, x: 720, y: 450, s: 1 }, { t: 3.2, x: 720, y: 600, s: 1.22 }]}
        shots={[{ src: "activity.png", from: 0 }]} />
    </AbsoluteFill>
  );
};

// ---------- 8. Outro ----------
export const Outro: React.FC = () => {
  const t = useT();
  const chips = ["Celo mainnet", "Textile FX corridors", "ERC-8004 agent identity", "ERC-8021 tag on every tx", "Payment sealed to the invoice", "Falls back to USD₮, never stuck"];
  const brand = sp(t, 3.4);
  return (
    <AbsoluteFill>
      <Bg dark />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, width: 1400, opacity: ip(t, [2.9, 3.3], [1, 0]) }}>
          {chips.map((c, i) => { const e = sp(t, 0.2 + i * 0.22); return (
            <span key={c} style={{ padding: "16px 26px", borderRadius: 999, border: "1px solid #2a3d34", background: "#111d18", color: "#eef3ee", fontFamily: SANS, fontWeight: 600, fontSize: 30, opacity: e, transform: `translateY(${(1 - e) * 20}px)` }}>
              <span style={{ color: "#3fd18b", marginRight: 10 }}>●</span>{c}
            </span>); })}
        </div>
        <div style={{ position: "absolute", textAlign: "center", opacity: brand, transform: `scale(${0.94 + 0.06 * brand})` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, justifyContent: "center" }}>
            <Img src={staticFile("icon.svg")} style={{ width: 96, height: 96, borderRadius: 24 }} />
            <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 96, color: "#eef3ee", letterSpacing: "-0.045em" }}>Cashlink</span>
          </div>
          <div style={{ fontFamily: SERIF_I, fontSize: 60, color: "#3fd18b", marginTop: 22, letterSpacing: "-0.02em" }}>Bill in dollars. Get paid in your own currency.</div>
          <div style={{ fontFamily: SANS, fontSize: 26, color: "#8a9a91", marginTop: 34, opacity: ip(t, [4.4, 4.9], [0, 1]) }}>Built on Celo for Agents Open for Business</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
