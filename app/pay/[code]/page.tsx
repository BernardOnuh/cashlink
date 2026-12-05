import { decodeInvoice, invoiceHash } from "@/lib/invoice";
import { agentAddress } from "@/lib/agent";
import { CURRENCIES } from "@/lib/config";
import PayClient from "./pay-client";
export const dynamic = "force-dynamic";

export default async function PayPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ tx?: string }> }) {
  const { code } = await params;
  const { tx } = await searchParams;
  let inv;
  try { inv = decodeInvoice(code); } catch (e: any) {
    return <main><h1>This link doesn’t work</h1><p className="lede">{e.message}. Ask for a new Cashlink.</p></main>;
  }
  let agent: string | null = null;
  try { agent = agentAddress(); } catch {}
  const tag = process.env.ATTRIBUTION_CODE || process.env.NEXT_PUBLIC_ATTRIBUTION_CODE || "";
  return (
    <main>
      <PayClient
        code={code}
        inv={inv}
        hash={invoiceHash(inv)}
        agent={agent}
        tag={tag}
        curLabel={CURRENCIES[inv.cur].label}
        initialTx={tx && /^0x[0-9a-fA-F]{64}$/.test(tx) ? tx : null}
      />
    </main>
  );
}
