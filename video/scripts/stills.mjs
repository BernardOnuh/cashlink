// npm run stills -- 3.5 20 40   -> out/still-<sec>.jpg at those seconds
import { execSync } from "node:child_process";
const secs = process.argv.slice(2).map(Number);
for (const s of secs) execSync(`npx remotion still Demo out/still-${s}.jpg --frame=${Math.round(s * 30)} --scale=0.5`, { stdio: "inherit" });
