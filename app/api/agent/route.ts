import { agentAddress, pub } from "@/lib/agent";
import { USDT } from "@/lib/config";
import { erc20Abi, formatEther, formatUnits } from "viem";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const address = agentAddress();
    const [celo, usdt] = await Promise.all([pub.getBalance({ address }), pub.readContract({ address: USDT, abi: erc20Abi, functionName: "balanceOf", args: [address] })]);
    return Response.json({ address, agentId: process.env.AGENT_ID || null, tagged: !!(process.env.ATTRIBUTION_CODE || process.env.NEXT_PUBLIC_ATTRIBUTION_CODE), celo: formatEther(celo), usdt: formatUnits(usdt, 6) });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
