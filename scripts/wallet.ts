// npm run wallet: creates the agent key in .env if missing (never printed), then prints the agent address and balances.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createPublicClient, erc20Abi, formatEther, formatUnits, http, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { config } from "dotenv";

const env = ".env";
const have = existsSync(env) ? readFileSync(env, "utf8") : "";
if (!/^AGENT_KEY=/m.test(have)) { appendFileSync(env, `${have && !have.endsWith("\n") ? "\n" : ""}AGENT_KEY=${generatePrivateKey()}\n`); console.log("created AGENT_KEY in .env"); }
config({ path: env, override: true });

const a = privateKeyToAccount(process.env.AGENT_KEY as Hex).address;
const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });
const [c, u] = await Promise.all([pub.getBalance({ address: a }), pub.readContract({ address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e", abi: erc20Abi, functionName: "balanceOf", args: [a] })]);
console.log(`Cashlink agent\n  ${a}\n  ${formatEther(c)} CELO · ${formatUnits(u, 6)} USD₮`);
console.log(`ATTRIBUTION_CODE ${process.env.ATTRIBUTION_CODE ? "set" : "MISSING (add the celo_… code from your Loops enrollment to .env)"}`);
