// ERC-8004 registration file: the agentURI the identity NFT points to.
import { agentAddress } from "@/lib/agent";
import { IDENTITY_REGISTRY, CHAIN_ID } from "@/lib/config";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const site = process.env.SITE_URL || new URL(req.url).origin;
  let wallet: string | undefined;
  try { wallet = agentAddress(); } catch {}
  return Response.json({
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "Cashlink",
    description: "Freelancers send one link and get paid in their own currency. Clients pay in USD₮; the Cashlink agent verifies the payment, converts it on Textile FX and delivers the local stablecoin (cNGN, wBRL, wMXN, wCOP, wARS, IDRX) to the freelancer's wallet on Celo.",
    image: `${site}/icon.svg`,
    services: [
      { name: "web", endpoint: site },
      { name: "settle", endpoint: `${site}/api/settle` },
      { name: "quote", endpoint: `${site}/api/quote` },
    ],
    ...(wallet ? { agentWallet: `eip155:${CHAIN_ID}:${wallet}` } : {}),
    x402Support: false,
    active: true,
    registrations: process.env.AGENT_ID ? [{ agentId: Number(process.env.AGENT_ID), agentRegistry: `eip155:${CHAIN_ID}:${IDENTITY_REGISTRY}` }] : [],
    supportedTrust: ["reputation"],
  });
}
