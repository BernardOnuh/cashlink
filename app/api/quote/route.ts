import { preview } from "@/lib/agent";
import { CURRENCIES, isCurrency, MIN_USD, MAX_USD } from "@/lib/config";
import { formatUnits, parseUnits } from "viem";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const cur = u.searchParams.get("cur") ?? "";
  const usd = u.searchParams.get("usd") ?? "";
  if (!isCurrency(cur)) return Response.json({ error: "unsupported currency" }, { status: 400 });
  const n = Number(usd);
  if (!(n >= MIN_USD && n <= MAX_USD) || !/^\d{1,4}(\.\d{1,2})?$/.test(usd)) return Response.json({ error: `amount must be $${MIN_USD}–$${MAX_USD}` }, { status: 400 });
  try {
    const c = CURRENCIES[cur];
    const p = await preview(c.token, parseUnits(usd, 6));
    if (!p.ok) return Response.json({ ok: false, reason: p.reason });
    const local = formatUnits(p.buyAmount, c.decimals);
    return Response.json({ ok: true, local, rate: Number(local) / n });
  } catch (e: any) {
    return Response.json({ ok: false, reason: e.message }, { status: 502 });
  }
}
