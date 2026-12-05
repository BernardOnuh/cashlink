// A Cashlink invoice lives entirely in its URL: no account, no database row to create.
// Its hash is written into the client's payment calldata, so a payment can only ever settle the invoice it was made for
// (nobody can point someone else's payment at a different wallet).
import { getAddress, isAddress, keccak256, stringToHex, type Address, type Hex } from "viem";
import { isCurrency, MAX_USD, MIN_USD, type Currency } from "./config";

export type Invoice = {
  v: 1;
  id: string;       // random, so two identical invoices are still distinct
  name: string;     // who is getting paid
  to: Address;      // their wallet
  cur: Currency;    // what they receive
  usd: string;      // amount the client pays in USD₮, e.g. "25" or "12.50"
  memo: string;     // what it is for
};

const b64url = {
  enc: (s: string) => (typeof Buffer !== "undefined" ? Buffer.from(s, "utf8").toString("base64") : btoa(unescape(encodeURIComponent(s))))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  dec: (s: string) => {
    const b = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
    return typeof Buffer !== "undefined" ? Buffer.from(b, "base64").toString("utf8") : decodeURIComponent(escape(atob(b)));
  },
};

export function validate(x: any): Invoice {
  if (!x || x.v !== 1) throw new Error("not a Cashlink invoice");
  const name = String(x.name ?? "").trim().slice(0, 60);
  const memo = String(x.memo ?? "").trim().slice(0, 140);
  const id = String(x.id ?? "");
  if (!/^[a-z0-9]{8,24}$/.test(id)) throw new Error("bad invoice id");
  if (!name) throw new Error("name is required");
  if (!isAddress(String(x.to))) throw new Error("wallet address is not valid");
  if (!isCurrency(String(x.cur))) throw new Error("unsupported currency");
  const usd = String(x.usd);
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(usd)) throw new Error("amount must be dollars with up to 2 decimals");
  const n = Number(usd);
  if (n < MIN_USD || n > MAX_USD) throw new Error(`amount must be between $${MIN_USD} and $${MAX_USD}`);
  return { v: 1, id, name, to: getAddress(String(x.to)), cur: x.cur, usd, memo };
}

/** Field order is fixed so the hash is stable. */
const canonical = (i: Invoice) => JSON.stringify({ v: i.v, id: i.id, name: i.name, to: i.to, cur: i.cur, usd: i.usd, memo: i.memo });

export const encodeInvoice = (i: Invoice) => b64url.enc(canonical(i));
export const decodeInvoice = (code: string) => validate(JSON.parse(b64url.dec(code)));
export const invoiceHash = (i: Invoice): Hex => keccak256(stringToHex(canonical(i)));

export function newId() {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  return Array.from(a, b => (b % 36).toString(36)).join("") + Date.now().toString(36);
}
