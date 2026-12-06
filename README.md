<div align="center">

<img src="public/icon.svg" width="72" alt="Cashlink" />

# Cashlink

**Bill in dollars. Get paid in your own currency.**

A freelancer sends one link. The client pays in USD₮ from any wallet.
An agent on Celo converts it on Textile FX and delivers local stablecoins to the freelancer, usually in under a minute.

[Live app](#) · [Demo video](#) · [Agent card](#) · Built for **Celo · Agents Open for Business**

</div>

<p align="center">
  <img src="docs/create.jpg" width="72%" alt="Create a payment link with a live Textile FX quote" />
  <img src="docs/mobile.jpg" width="22%" alt="Client payment page on a phone" />
</p>

---

## The problem

Freelancers in emerging markets bill international clients in dollars, but they pay rent in naira, reais, pesos and rupiah. The step between the two is slow, opaque and expensive.

- **Moving money into these markets costs a lot.** The World Bank puts the global average cost of sending $200 at **6.36%**, more than double the UN target of 3%. Into Sub-Saharan Africa it is **8.46%**, and bank transfers average about **15%** ([World Bank RPW](https://remittanceprices.worldbank.org), Q3 2025 data).¹
- **Freelancer payment apps add hidden FX charges.** PayPal's receiving fee plus currency markup commonly reaches **4.5–8%** per payment, and Payoneer's FX markup can reach about **3.5%**. The freelancer usually learns the real rate only after the money arrives.
- **People already use stablecoins for this.** A 2026 BVNK / YouGov survey reports that contractors and gig workers in emerging markets receive about **35%** of their monthly income in stablecoins.
- **The building blocks exist but aren't joined up.** Local-currency stablecoins are live on Celo (cNGN launched in August 2026, alongside wBRL, wMXN, wCOP, wARS and IDRX), and Textile FX quotes them against USD₮ from live market makers. A freelancer still has to receive dollars, find a swap and convert it themselves.

¹ *World Bank figures measure family remittances, the best official measure of moving money into these markets, not freelancer platform fees specifically.*

## The solution

Cashlink turns "get paid in my currency" into a link.

| | |
|---|---|
| **No sign-up** | The invoice lives inside the link. Nothing to register, no database row about you. |
| **Rate before you send** | The create page shows a live Textile FX quote, so the freelancer knows what they'll receive. |
| **Any wallet** | Clients pay from MiniPay, Valora, MetaMask, Trust, OKX, Coinbase, Rainbow and hundreds more over WalletConnect. |
| **Sealed to the invoice** | The invoice's hash is written into the payment itself, so nobody can redirect it by editing a link. |
| **Never stuck** | If no market maker is quoting the currency at that moment, the freelancer is paid in USD₮ and the receipt says so. |
| **Receipt on-chain** | The payment page becomes the receipt: payment, FX swap and payout, each a Celo transaction anyone can open. |

## How it works

```mermaid
sequenceDiagram
    autonumber
    actor F as Freelancer
    actor C as Client
    participant A as Cashlink agent (ERC-8004)
    participant T as Textile FX
    F->>F: Create link (amount, currency, wallet) with live quote
    F-->>C: Share link (WhatsApp, Telegram, email)
    C->>A: USD₮ transfer + invoice hash + ERC-8021 tag  [tx 1]
    A->>A: Verify: USD₮, exact amount, sealed to this invoice, settled once
    A->>T: Taker proof (EIP-712) → firm RFQ quote
    A->>T: Swap USD₮ → local stablecoin  [tx 2, tagged]
    A->>F: Transfer cNGN / wBRL / wMXN / wCOP / wARS / IDRX  [tx 3, tagged]
    A-->>C: Live progress, then the receipt
```

### Payment binding

An invoice is a small JSON object (`id, name, wallet, currency, usd, memo`), base64url-encoded into the URL. The client's payment is an ordinary USD₮ `transfer` with extra bytes appended (ERC-20 ignores trailing calldata):

```
transfer(agent, amount) ‖ keccak256(invoice) ‖ ERC-8021 attribution suffix
```

Before doing anything, the agent checks that the transaction:

- succeeded,
- is a USD₮ transfer of exactly the invoice amount to the agent, and
- carries this invoice's hash.

A link edited to point at another wallet has a different hash, so it can't claim someone else's payment. Requests that fail these checks leave no record.

### Settlement guarantees

- **Once per payment.** A lock per payment transaction (Redis `SET NX` in production) stops double settlement.
- **Resumable.** Each step is recorded as it happens. A retry after a failure finishes only what's left; a completed swap is never repeated.
- **Receipt-accurate.** The amount paid out is read from the swap receipt's `Transfer` logs, not a balance difference, so concurrent settlements can't mix.
- **Tagged.** Every agent transaction is sent through `withAttribution` (ERC-8021), and the client's payment carries the same tag, added in the browser.

## Hackathon requirements

| Requirement | How Cashlink meets it |
|---|---|
| Runs on Celo mainnet | Chain 42220, mainnet USD₮ and local stablecoins |
| Agent with ERC-8004 identity | `npm run register` mints the identity on `0x8004A169…a432`; the registration file is served at `/agent.json` |
| ERC-8021 attribution on every counted tx | Client payment (browser `toDataSuffix`) and every agent tx (`withAttribution`). The app refuses to send untagged transactions. |
| Stablecoin Corridors: Textile conversion in the product flow | Each settlement is a tagged Textile RFQ swap |
| Local-stablecoin payment to a recipient outside the team | The payout leg delivers cNGN / wBRL / … to the freelancer's wallet |
| Public repo, new code | This repository, written for this hackathon |

## Status

| | |
|---|---|
| ✅ | Create link, live quotes, client pay page, wallet picker (RainbowKit + WalletConnect), MiniPay auto-connect |
| ✅ | Agent settlement pipeline: verify, Textile RFQ, swap, payout, USD₮ fallback, retry |
| ✅ | Activity page, receipts, ERC-8004 registration file, mobile layout |
| ⏳ | Agent ERC-8004 registration and first mainnet settlement (needs the enrollment attribution code and gas) |
| ⏳ | Public deployment |

**Corridor liquidity (live Textile quotes, Dec 2026):** cNGN and wARS quote reliably. wBRL, wMXN, wCOP and IDRX often have no maker online; those payments fall back to USD₮.

## Run it locally

```bash
npm install
npm run wallet      # creates AGENT_KEY in .env (never printed) and shows the agent address + balances
# edit .env: ATTRIBUTION_CODE, SITE_URL, NEXT_PUBLIC_WC_PROJECT_ID; send the agent ~0.5 CELO for gas
npm run dev         # http://localhost:3300
npm run register    # mint the agent's ERC-8004 identity (tagged), then set AGENT_ID
```

### Environment

| Variable | Required | Purpose |
|---|---|---|
| `AGENT_KEY` | yes | Agent wallet key. Created by `npm run wallet`. Never commit it. |
| `ATTRIBUTION_CODE` | yes | The `celo_…` code from Loops enrollment. Nothing is sent without it. |
| `SITE_URL` | yes | Public URL, used for the ERC-8004 `agentURI` |
| `NEXT_PUBLIC_WC_PROJECT_ID` | for mobile wallets | Free at [dashboard.reown.com](https://dashboard.reown.com) |
| `AGENT_ID` | after register | ERC-8004 agent id, shown in `/agent.json` |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | on Vercel | Settlement records and locks. Vercel's Upstash integration also sets `KV_REST_API_*`, which work too. Local runs use `data/settlements.json`. |
| `CELO_RPC` | no | Defaults to `https://forno.celo.org` |

### Deploy (Vercel)

Import the repo, add the variables above, and add an Upstash Redis store from the Vercel Marketplace. `/api/settle` runs for up to 300 s (`maxDuration`), enough for a firm quote, the swap and the payout.

## API

| Route | Method | Description |
|---|---|---|
| `/api/quote?cur=cNGN&usd=25` | GET | Indicative Textile quote: `{ ok, local, rate }` |
| `/api/settle` | POST | `{ code, txHash }`: verify and settle a payment. Idempotent. |
| `/api/settle?tx=0x…` | GET | Progress and receipt of one settlement |
| `/api/activity` | GET | Recent settlements |
| `/api/agent` | GET | Agent address, balances, ERC-8004 id |
| `/agent.json` | GET | ERC-8004 registration file |

## Project structure

```
app/
  page.tsx, create-link.tsx    create a link with a live preview
  pay/[code]/                  client payment page and receipt
  activity/                    all settlements
  api/                         quote · settle · activity · agent
  agent.json/                  ERC-8004 registration file
  providers.tsx, wallet-button.tsx   RainbowKit / wagmi / WalletConnect
lib/
  agent.ts        server-only: verification, Textile RFQ, swap, payout
  invoice.ts      link encoding and invoice hash
  store.ts        settlement records (Upstash Redis or JSON file)
  config.ts       chain, tokens, currencies
  wagmi.ts        wallet list
scripts/          wallet.ts, register.ts
video/            Remotion demo video (real UI captures, narration)
```

## Stack

Next.js 16 · React 19 · viem · wagmi + RainbowKit (WalletConnect) · `@celo/attribution-tags` (ERC-8021) · Textile FX keyless RFQ v2 · ERC-8004 Identity Registry · Upstash Redis · Celo mainnet

## Roadmap

- Recurring invoices and retainers
- Partial payments and tips
- More corridors as Textile adds makers (KES, GHS, PHP)
- Optional email or WhatsApp notification when a payment lands
- Freelancer dashboard filtered by wallet

## Security notes

- The agent holds funds only between receiving a payment and paying it out. Nothing is pooled.
- The agent key lives only in the server environment. `lib/agent.ts` is `server-only`.
- The invoice in a link is public by design: it holds what the client needs to pay, and nothing private.
- Untagged mainnet transactions are refused at the code level.

## License

MIT
