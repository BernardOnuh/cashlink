// npm run register: mints the agent's ERC-8004 identity on Celo (tagged), pointing at SITE_URL/agent.json.
// Then set AGENT_ID in .env and in the deployment's environment.
import { createPublicClient, createWalletClient, http, parseEventLogs, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";
import { config } from "dotenv";
config({ path: ".env" });

const REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
const abi = [
  { type: "function", name: "register", stateMutability: "nonpayable", inputs: [{ name: "agentURI", type: "string" }], outputs: [{ name: "agentId", type: "uint256" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "event", name: "Registered", inputs: [{ name: "agentId", type: "uint256", indexed: true }, { name: "agentURI", type: "string", indexed: false }, { name: "owner", type: "address", indexed: true }] },
] as const;

const site = process.env.SITE_URL?.replace(/\/$/, "");
const code = process.env.ATTRIBUTION_CODE?.trim();
if (!site) throw new Error("set SITE_URL in .env to the deployed site, e.g. https://cashlink.vercel.app");
if (!code) throw new Error("set ATTRIBUTION_CODE in .env first: the registration must be tagged");
if (process.env.AGENT_ID) throw new Error(`already registered as agent ${process.env.AGENT_ID}`);

const account = privateKeyToAccount(process.env.AGENT_KEY as Hex);
const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });
const w = createWalletClient({ account, chain: celo, transport: http("https://forno.celo.org") }).extend(withAttribution(code));
const uri = `${site}/agent.json`;
console.log(`registering ${account.address} with agentURI ${uri}`);
const hash = await w.writeContract({ address: REGISTRY, abi, functionName: "register", args: [uri] });
const r = await pub.waitForTransactionReceipt({ hash });
const ev = parseEventLogs({ abi, logs: r.logs, eventName: "Registered" })[0];
console.log(`tx https://celoscan.io/tx/${hash}`);
console.log(`agentId ${ev?.args.agentId}  ->  add AGENT_ID=${ev?.args.agentId} to .env and to the deployment env`);
console.log(`8004scan: https://www.8004scan.io/agents/celo/${ev?.args.agentId}`);
