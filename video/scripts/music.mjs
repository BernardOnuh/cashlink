// Original score for the Cashlink demo, synthesised from scratch (no samples, no licensed audio).
// Warm, optimistic: soft pads, plucked arpeggio, light drums from the brand reveal, chimes on the money moments.
// Timing comes from src/timeline.json.   node scripts/music.mjs -> public/audio/music.wav
import fs from "node:fs";
const TL = JSON.parse(fs.readFileSync(new URL("../src/timeline.json", import.meta.url), "utf8"));
const at = id => TL.scenes.find(s => s.id === id).from;
const SR = 44100, T = TL.total, N = Math.ceil(SR * T);
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const nf = m => 440 * 2 ** ((m - 69) / 12);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const saw = (f, x) => 2 * ((f * x) % 1) - 1;

const pad = (t0, t1, notes, a, att = 1.5, rel = 1.5) => { for (let i = Math.floor(t0 * SR); i < Math.min(N, (t1 + rel) * SR); i++) { const t = i / SR; const env = Math.min(1, (t - t0) / att) * (t > t1 ? Math.max(0, 1 - (t - t1) / rel) : 1); let v = 0; notes.forEach((m, j) => { const f = nf(m); v += Math.sin(2 * Math.PI * f * t + 0.4 * Math.sin(t * 0.7 + j)) + 0.3 * Math.sin(2 * Math.PI * f * 1.003 * t) + 0.12 * Math.sin(2 * Math.PI * f * 2.001 * t); }); add(i, v * env * a, Math.sin(t * 0.25) * 0.2); } };
const pluck = (t0, m, a, pan) => { const s0 = Math.floor(t0 * SR), f = nf(m); let lp = 0; for (let k = 0; k < SR * 0.6; k++) { const x = k / SR; const raw = saw(f, x) * 0.5 + saw(f * 1.006, x) * 0.5; lp += (0.03 + 0.4 * Math.exp(-x * 20)) * (raw - lp); add(s0 + k, lp * Math.exp(-x * 5.5) * a, pan); } };
const bell = (t0, m, a, pan = 0) => { const s0 = Math.floor(t0 * SR), f = nf(m); for (let k = 0; k < SR * 2.5; k++) { const x = k / SR; const mod = Math.sin(2 * Math.PI * f * 3.5 * x) * 1.2 * Math.exp(-x * 6); add(s0 + k, Math.sin(2 * Math.PI * f * x + mod) * Math.exp(-x * 1.8) * a * Math.min(1, x / 0.002), pan); } };
const kick = (t0, a = 0.5) => { const s0 = Math.floor(t0 * SR); let ph = 0; for (let k = 0; k < SR * 0.3; k++) { const x = k / SR; ph += 2 * Math.PI * (50 + 100 * Math.exp(-x * 35)) / SR; add(s0 + k, Math.sin(ph) * Math.exp(-x * 10) * a); } };
const hat = (t0, a = 0.03) => { const s0 = Math.floor(t0 * SR); let p = 0; for (let k = 0; k < SR * 0.04; k++) { const n = rand(); add(s0 + k, (n - p) * Math.exp(-k / SR * 100) * a, 0.3); p = n; } };
const snap = (t0, a = 0.08) => { const s0 = Math.floor(t0 * SR); let bp = 0; for (let k = 0; k < SR * 0.15; k++) { const x = k / SR, n = rand(); bp += 0.3 * (n - bp); add(s0 + k, (n - bp) * Math.exp(-x * 30) * a, -0.15); } };
const bass = (t0, m, dur, a) => { const s0 = Math.floor(t0 * SR), f = nf(m); for (let k = 0; k < SR * dur; k++) { const x = k / SR; add(s0 + k, (Math.sin(2 * Math.PI * f * x) + 0.25 * Math.sin(4 * Math.PI * f * x)) * a * Math.min(1, x / 0.01) * Math.min(1, (dur - x) / 0.05)); } };
const whoosh = (t0, d, a) => { let p = 0; for (let i = Math.floor(t0 * SR); i < (t0 + d) * SR; i++) { const u = (i / SR - t0) / d; const env = Math.sin(Math.PI * u) ** 2; p += (0.02 + 0.25 * env) * (rand() - p); add(i, p * env * a, (u - 0.5) * 0.8); } };

const beat = 60 / TL.bpm, bar = beat * 4;
// D major-ish progression: D  Bm  G  A
const prog = [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]];
const roots = [38, 35, 31, 33];

// intro: pad only, gentle
pad(0, at("brand") + 0.2, [50, 57, 62, 66], 0.035, 2.5, 1.5);
for (let i = 0; i < 6; i++) bell(0.3 + i * 1.3, [74, 78, 81, 76, 78, 85][i], 0.03, (i % 2 ? 0.3 : -0.3));

// groove from the brand reveal to the outro
const g0 = at("brand"), g1 = at("outro") + 3.4;
for (let t = g0, n = 0; t < g1; t += bar, n++) {
  const c = prog[n % 4];
  pad(t, t + bar, c.slice(0, 3).map(m => m - 12), 0.022, 0.4, 0.6);
  bass(t, roots[n % 4], bar * 0.48, 0.10); bass(t + bar / 2, roots[n % 4], bar * 0.45, 0.08);
  for (let s = 0; s < 8; s++) pluck(t + s * beat / 2, c[[0, 2, 1, 3, 2, 1, 3, 2][s]] + 12, 0.035, s % 2 ? 0.35 : -0.35);
  if (t >= at("create") - 0.01) for (let b = 0; b < 4; b++) { kick(t + b * beat, 0.32); hat(t + b * beat + beat / 2); if (b % 2) snap(t + b * beat); }
}
// money moments: chimes when the coin lands and on "Paid"
const st = at("settle");
[[st + 2.5, 81], [st + 5.1, 83], [st + 7.5, 86], [at("paid") + 0.3, 86], [at("paid") + 0.55, 90]].forEach(([t, m]) => { bell(t, m, 0.07); bell(t + 0.08, m + 7, 0.04, 0.3); });
// transitions
TL.scenes.slice(1).forEach(s => whoosh(s.from - 0.45, 0.8, 0.12));
// outro: resolve
pad(at("outro") + 3.2, T - 0.3, [50, 57, 62, 66, 69], 0.04, 0.6, 1.2);
bell(at("outro") + 3.4, 74, 0.08); bell(at("outro") + 3.6, 78, 0.06, 0.3); bell(at("outro") + 3.8, 81, 0.06, -0.3);

// fade out + normalise + write 16-bit WAV
const fadeStart = (T - 1.6) * SR;
let peak = 0; for (let i = 0; i < N; i++) { const f = i > fadeStart ? Math.max(0, 1 - (i - fadeStart) / (1.6 * SR)) : 1; L[i] *= f; R[i] *= f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const g = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4); }
fs.writeFileSync(new URL("../public/audio/music.wav", import.meta.url), buf);
console.log(`wrote public/audio/music.wav (${T}s)`);
