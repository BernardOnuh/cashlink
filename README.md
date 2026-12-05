# Cashlink

**Invoice in dollars. Get paid in your own currency.**

A freelancer makes a Cashlink (name, wallet, local currency, amount in USD) and sends it to a client. The client pays in USD₮ from MiniPay or any Celo wallet. The Cashlink agent verifies the payment, converts it on **Textile FX**, and delivers the local stablecoin to the freelancer, usually in under a minute. Every settlement leaves three linked transactions on Celo mainnet: payment → FX swap → payout.

Built for Celo **Agents Open for Business**: Stablecoin Corridors (Textile FX) track.

## How it works

```
client wallet ──USD₮ transfer + invoice hash + ERC-8021 tag──▶ Cashlink agent
                                                                  │ verify: right token, exact amount, sealed to this invoice
                                                                  │ Textile RFQ: taker proof → firm quote → approve → swap (tagged)
                                                                  ▼
freelancer wallet ◀──────────── cNGN / wBRL / wMXN / wCOP / wARS / IDRX (tagged)
```

- **The invoice lives in the link.** No accounts, no sign-up. The link encodes the invoice; its keccak hash is appended to the client's USD₮ transfer calldata (ERC-20 ignores trailing bytes), so a payment can only ever settle the invoice it was made for. Nobody can redirect someone else's payment to a different wallet by editing a link.
- **Idempotent settlement.** Each payment is settled once (lock per payment tx). If a step fails, the record keeps what already happened and a retry only finishes the rest (a completed swap is never repeated).
- **Never stuck.** If no Textile maker is quoting the corridor at that moment, the agent pays the freelancer the USD₮ instead and says so on the receipt.
- **Tagged.** The client's payment carries the ERC-8021 attribution suffix (added in the browser); every agent transaction is tagged through `withAttribution`.
- **Agent identity.** The agent wallet is registered on the ERC-8004 Identity Registry (`0x8004A169…a432`) with `agentURI = <site>/agent.json`.

## Pages

| Route | What |
|---|---|
| `/` | Create a link, with a live Textile quote of what you'd receive |
| `/pay/<code>` | Client pays; live settlement steps; becomes the shareable receipt (`?tx=`) |
| `/activity` | Every settlement with its three transactions |
| `/agent.json` | ERC-8004 registration file |
| `/api/quote`, `/api/settle`, `/api/agent` | JSON endpoints |

## Run it

```bash
npm install
npm run wallet          # creates AGENT_KEY in .env (never printed) and shows the agent address
# add ATTRIBUTION_CODE (from Loops enrollment) and SITE_URL to .env; send the agent ~0.5 CELO for gas
npm run dev             # http://localhost:3300
npm run register        # mint the ERC-8004 identity (tagged); then set AGENT_ID
```

On Vercel set `AGENT_KEY`, `ATTRIBUTION_CODE`, `SITE_URL`, `AGENT_ID` and an Upstash Redis store (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`, or the `KV_REST_API_*` pair Vercel's Upstash integration adds). Locally, settlements are kept in `data/settlements.json`.

## Stack

Next.js 16 · viem · `@celo/attribution-tags` (ERC-8021) · Textile FX keyless RFQ v2 · ERC-8004 Identity Registry · Celo mainnet
