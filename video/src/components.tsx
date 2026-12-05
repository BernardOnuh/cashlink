import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, E, ip, MONO, SANS, SERIF, SHOTS, sp } from "./lib";

/** Warm background matching the app, with soft green/lime glows. */
export const Bg: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <AbsoluteFill style={{
    background: dark
      ? `radial-gradient(1100px 650px at 85% -10%, rgba(63,209,139,0.18), transparent 70%), radial-gradient(900px 600px at -10% 110%, rgba(200,241,105,0.10), transparent 70%), ${C.deep}`
      : `radial-gradient(1100px 650px at 88% -12%, rgba(11,107,69,0.16), transparent 70%), radial-gradient(900px 600px at -8% 8%, rgba(200,241,105,0.28), transparent 70%), ${C.bg}`,
  }} />
);

type Cam = { t: number; x: number; y: number; s: number };
/** Interpolated camera over keyframes (page CSS px focus point + zoom). */
const camAt = (t: number, keys: Cam[]): Cam => {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.t) { const k = ip(t, [a.t, b.t], [0, 1], E.inOut); return { t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, s: a.s + (b.s - a.s) * k }; }
  }
  return keys[keys.length - 1];
};

/** A browser window showing a 1440×900 capture, with a camera that pans/zooms. Cross-fades between shots. */
export const Browser: React.FC<{
  t: number; url: string; shots: { src: string; from: number }[]; cam: Cam[];
  width?: number; x?: number; y?: number; enter?: number; children?: React.ReactNode;
}> = ({ t, url, shots, cam, width = 1400, x = (1920 - 1400) / 2, y = 96, enter = 0, children }) => {
  const k = width / 1440, h = 900 * k;
  const c = camAt(t, cam);
  const s = Math.max(1, c.s);
  let tx = width / 2 - c.x * k * s, ty = h / 2 - c.y * k * s;
  tx = Math.min(0, Math.max(width - width * s, tx)); ty = Math.min(0, Math.max(h - h * s, ty));
  const e = sp(t, enter, { damping: 18 });
  return (
    <div style={{ position: "absolute", left: x, top: y + (1 - e) * 60, width, opacity: e, borderRadius: 18, overflow: "hidden",
      boxShadow: "0 2px 0 rgba(17,35,27,0.05), 0 40px 90px -30px rgba(17,35,27,0.45)", border: `1px solid ${C.line}`, background: C.card }}>
      <div style={{ height: 44, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", background: "#efe9dc", borderBottom: `1px solid ${C.line}` }}>
        {["#ff5f57", "#febc2e", "#28c840"].map(c => <span key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
        <div style={{ marginLeft: 18, flex: 1, maxWidth: 620, height: 28, borderRadius: 8, background: "#fffdf8", display: "flex", alignItems: "center", padding: "0 12px", fontFamily: SANS, fontSize: 15, color: C.muted, gap: 8 }}>
          <span style={{ fontSize: 12 }}>🔒</span>{url}
        </div>
      </div>
      <div style={{ position: "relative", width, height: h, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width, height: h, transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: "0 0" }}>
          {shots.map((sh, i) => {
            const next = shots[i + 1];
            const o = Math.min(ip(t, [sh.from, sh.from + 0.35], [i === 0 ? 1 : 0, 1]), next ? ip(t, [next.from, next.from + 0.35], [1, 0]) : 1);
            return <Img key={sh.src} src={staticFile(`shots/${sh.src}`)} style={{ position: "absolute", inset: 0, width, height: h, opacity: o }} />;
          })}
          {children}
        </div>
      </div>
    </div>
  );
};

/** Phone frame around a 390×844 capture. */
export const Phone: React.FC<{ src: string; height?: number; style?: React.CSSProperties; scrollY?: number }> = ({ src, height = 820, style, scrollY = 0 }) => {
  const w = height * 390 / 844;
  return (
    <div style={{ position: "absolute", width: w + 26, height: height + 26, borderRadius: 58, background: "#0e1612", padding: 13, boxShadow: "0 50px 100px -30px rgba(10,19,16,0.55)", ...style }}>
      <div style={{ width: w, height, borderRadius: 46, overflow: "hidden", position: "relative", background: C.bg }}>
        <Img src={staticFile(`shots/${src}`)} style={{ width: w, position: "absolute", top: -scrollY }} />
        <div style={{ position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)", width: 118, height: 34, borderRadius: 20, background: "#0e1612" }} />
      </div>
    </div>
  );
};

/** "1 · Make a link" pill. */
export const StepTag: React.FC<{ t: number; n: string; text: string; at?: number; x?: number; y?: number }> = ({ t, n, text, at = 0.2, x = 260, y = 40 }) => {
  const e = sp(t, at);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 14, opacity: e, transform: `translateY(${(1 - e) * -16}px)`, zIndex: 5 }}>
      <span style={{ width: 44, height: 44, borderRadius: 22, background: C.ink, color: C.lime, display: "grid", placeItems: "center", fontFamily: SANS, fontWeight: 800, fontSize: 20 }}>{n}</span>
      <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, color: C.ink, letterSpacing: "-0.02em" }}>{text}</span>
    </div>
  );
};

/** Floating caption card. */
export const Caption: React.FC<{ t: number; at: number; until: number; children: React.ReactNode; x?: number; y?: number; w?: number }> = ({ t, at, until, children, x = 1180, y = 760, w = 600 }) => {
  const e = sp(t, at, { damping: 16 });
  const out = ip(t, [until - 0.3, until], [1, 0], E.inOut);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, padding: "22px 26px", borderRadius: 20, background: C.ink, color: "#eef3ee",
      fontFamily: SANS, fontSize: 27, lineHeight: 1.35, fontWeight: 500, letterSpacing: "-0.01em", opacity: e * out,
      transform: `translateY(${(1 - e) * 24}px)`, boxShadow: "0 30px 60px -20px rgba(10,19,16,0.55)", zIndex: 6 }}>
      {children}
    </div>
  );
};

/** Ring highlight around a page rect (CSS px of the 1440×900 capture), drawn inside <Browser> children. */
export const Ring: React.FC<{ t: number; at: number; until: number; r?: { x: number; y: number; width: number; height: number }; k?: number; pad?: number }> = ({ t, at, until, r, k = 1400 / 1440, pad = 8 }) => {
  if (!r) return null;
  const e = sp(t, at, { damping: 12, stiffness: 160 }) * ip(t, [until - 0.3, until], [1, 0]);
  return <div style={{ position: "absolute", left: (r.x - pad) * k, top: (r.y - pad) * k, width: (r.width + pad * 2) * k, height: (r.height + pad * 2) * k,
    border: `4px solid ${C.accent2}`, borderRadius: 18, opacity: e, transform: `scale(${1.06 - 0.06 * e})`, boxShadow: `0 0 0 8px rgba(14,138,89,0.15)` }} />;
};

/** Honest label while the settlement screens use sample values. */
export const SampleBadge: React.FC<{ t: number }> = ({ t }) => SHOTS.sample ? (
  <div style={{ position: "absolute", right: 40, top: 40, padding: "9px 16px", borderRadius: 999, background: "rgba(255,253,248,0.92)", border: `1px solid ${C.line}`,
    fontFamily: SANS, fontSize: 18, fontWeight: 600, color: C.muted, opacity: ip(t, [0.2, 0.6], [0, 1]), zIndex: 8 }}>
    Sample settlement · mainnet run pending
  </div>
) : null;

export const Mono: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <span style={{ fontFamily: MONO, ...style }}>{children}</span>;
export const Serif: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <span style={{ fontFamily: SERIF, ...style }}>{children}</span>;
