// Shared by the browser and the server: chain, tokens, currencies. Nothing secret here.
import type { Address } from "viem";

export const CHAIN_ID = 42220; // Celo mainnet
export const RPC = process.env.NEXT_PUBLIC_CELO_RPC || "https://forno.celo.org";
export const EXPLORER = "https://celoscan.io";
export const TEXTILE_API = "https://api.textilecredit.com/v2";
export const IDENTITY_REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432" as Address; // ERC-8004 on Celo

/** What clients pay in. 6 decimals. */
export const USDT = "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e" as Address;

/** Local stablecoins a freelancer can be paid in, all quoted against USD₮ on Textile FX. */
export const CURRENCIES = {
  cNGN: { flag: "🇳🇬", token: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f" as Address, decimals: 6, label: "Nigerian naira", symbol: "₦" },
  wBRL: { flag: "🇧🇷", token: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0" as Address, decimals: 18, label: "Brazilian real", symbol: "R$" },
  wMXN: { flag: "🇲🇽", token: "0x337E7456B420bD3481e7FA61fA9850343d610d34" as Address, decimals: 18, label: "Mexican peso", symbol: "MX$" },
  wCOP: { flag: "🇨🇴", token: "0x8a1D45e102e886510e891d2Ec656a708991e2D76" as Address, decimals: 18, label: "Colombian peso", symbol: "COL$" },
  wARS: { flag: "🇦🇷", token: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D" as Address, decimals: 18, label: "Argentine peso", symbol: "AR$" },
  IDRX: { flag: "🇮🇩", token: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22" as Address, decimals: 2, label: "Indonesian rupiah", symbol: "Rp" },
} as const;
export type Currency = keyof typeof CURRENCIES;
export const isCurrency = (c: string): c is Currency => c in CURRENCIES;

/** Textile's minimum trade. */
export const MIN_USD = 1;
export const MAX_USD = 2000;

export const txUrl = (h: string) => `${EXPLORER}/tx/${h}`;
export const addrUrl = (a: string) => `${EXPLORER}/address/${a}`;
export const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`;
