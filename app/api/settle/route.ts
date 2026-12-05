import { settle } from "@/lib/agent";
import * as store from "@/lib/store";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** POST { code, txHash }: the client page calls this right after its payment is sent. Safe to call again (idempotent per payment). */
export async function POST(req: Request) {
  const { code, txHash } = await req.json().catch(() => ({}));
  if (typeof code !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(String(txHash))) return Response.json({ error: "code and txHash are required" }, { status: 400 });
  try {
    return Response.json(await settle(code, txHash));
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}

/** GET ?tx=0x…: progress of one settlement. */
export async function GET(req: Request) {
  const tx = new URL(req.url).searchParams.get("tx") ?? "";
  if (!/^0x[0-9a-fA-F]{64}$/.test(tx)) return Response.json({ error: "tx required" }, { status: 400 });
  return Response.json(await store.get(tx));
}
