import * as store from "@/lib/store";
import { CURRENCIES, isCurrency, short, txUrl, addrUrl } from "@/lib/config";
export const dynamic = "force-dynamic";

const fmt = (s: string) => Number(s).toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export default async function Activity() {
  const all = await store.list(200);
  const paid = all.filter(s => s.status === "paid" || s.status === "paid_usdt");
  const volume = paid.reduce((a, s) => a + Number(s.usd), 0);
  const people = new Set(paid.map(s => s.to.toLowerCase())).size;
  return (
    <main>
      <span className="eyebrow"><i />Live settlements on Celo mainnet</span><h1 style={{ fontSize: "clamp(40px,6vw,60px)" }}>Activity</h1>
      <p className="lede">Every Cashlink settlement, with the client’s payment, the Textile FX conversion and the payout linked on Celo.</p>
      <div className="stats">
        <div className="stat"><b>{paid.length}</b><span className="sub">settled payments</span></div>
        <div className="stat"><b>${volume.toLocaleString("en-US", { maximumFractionDigits: 2 })}</b><span className="sub">paid by clients</span></div>
        <div className="stat"><b>{people}</b><span className="sub">freelancers paid</span></div>
      </div>
      <div className="card tablewrap">
        {all.length === 0 ? <div className="empty"><b>No settlements yet</b>The first paid Cashlink will appear here with all three transactions.</div> : (
          <table>
            <thead><tr><th>When</th><th>Paid to</th><th>Client paid</th><th>Received</th><th>Transactions</th><th>Status</th></tr></thead>
            <tbody>
              {all.map(s => {
                const c = isCurrency(s.cur) ? CURRENCIES[s.cur] : null;
                return (
                  <tr key={s.paymentTx}>
                    <td className="sub">{new Date(s.createdAt).toISOString().slice(0, 16).replace("T", " ")} UTC</td>
                    <td>{s.name}<div className="mono"><a href={addrUrl(s.to)} target="_blank" rel="noreferrer">{short(s.to)}</a></div>{s.memo && <div className="sub">{s.memo}</div>}</td>
                    <td>${fmt(s.usd)}</td>
                    <td>{s.received ? (s.status === "paid_usdt" ? `${fmt(s.received)} USD₮` : `${c?.symbol ?? ""}${fmt(s.received)} ${s.cur}`) : "—"}</td>
                    <td className="mono">
                      <div><a href={txUrl(s.paymentTx)} target="_blank" rel="noreferrer">pay {short(s.paymentTx)}</a></div>
                      {s.swapTx && <div><a href={txUrl(s.swapTx)} target="_blank" rel="noreferrer">fx {short(s.swapTx)}</a></div>}
                      {s.payoutTx && <div><a href={txUrl(s.payoutTx)} target="_blank" rel="noreferrer">out {short(s.payoutTx)}</a></div>}
                    </td>
                    <td><span className={`pill ${s.status === "paid" ? "" : s.status === "paid_usdt" ? "warn" : s.status === "failed" ? "bad" : "muted"}`}>{s.status === "paid_usdt" ? "paid in USD₮" : s.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
