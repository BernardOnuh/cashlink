import { Easing, interpolate, spring, useCurrentFrame } from "remotion";
import { loadFont as serif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { loadFont as jb } from "@remotion/google-fonts/JetBrainsMono";
import timeline from "./timeline.json";
import shots from "../public/shots/data.json";

export const TL = timeline;
export const FPS = TL.fps;
export const TOTAL = TL.total;
export const SHOTS = shots as any;
export const scene = (id: string) => TL.scenes.find(s => s.id === id)!;

// The app's own palette (app/globals.css, light theme).
export const C = {
  bg: "#f3efe6", bg2: "#ebe5d8", card: "#fffdf8", ink: "#11231b", ink2: "#2b3d34", muted: "#6c7a72",
  line: "#e2dccd", accent: "#0b6b45", accent2: "#0e8a59", soft: "#dcefe3", lime: "#c8f169", deep: "#0a1310",
};
export const SERIF = serif("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
export const SERIF_I = serif("italic", { weights: ["400"], subsets: ["latin"] }).fontFamily;
export const SANS = inter("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] }).fontFamily;
export const MONO = jb("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily;

export const E = { out: Easing.bezier(0.16, 1, 0.3, 1), inOut: Easing.bezier(0.65, 0, 0.35, 1), in: Easing.bezier(0.7, 0, 0.84, 0) };
export const ip = (t: number, i: [number, number], o: [number, number], e: (x: number) => number = E.out) =>
  interpolate(t, i, o, { easing: e, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
export const sp = (t: number, at: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  spring({ frame: Math.max(0, (t - at) * FPS), fps: FPS, config: { damping: 15, stiffness: 120, mass: 0.7, ...cfg } });
export const useT = () => useCurrentFrame() / FPS;
/** fade in at a, out at b (seconds, local) */
export const fio = (t: number, a: number, b: number, d = 0.4) => Math.min(ip(t, [a, a + d], [0, 1]), ip(t, [b - d, b], [1, 0], E.inOut));
