"use client";
// Minimal injected-wallet helper (MiniPay, MetaMask, Valora, Rabby…). No wagmi needed for one transfer.
import { createPublicClient, createWalletClient, custom, encodeFunctionData, erc20Abi, http, concat, type Address, type Hex } from "viem";
import { celo } from "viem/chains";
import { toDataSuffix } from "@celo/attribution-tags";
import { CHAIN_ID, RPC, USDT } from "./config";

declare global { interface Window { ethereum?: any } }

export const pub = createPublicClient({ chain: celo, transport: http(RPC) });
export const hasWallet = () => typeof window !== "undefined" && !!window.ethereum;
export const isMiniPay = () => typeof window !== "undefined" && !!window.ethereum?.isMiniPay;

export async function connect(): Promise<Address> {
  if (!window.ethereum) throw new Error("No wallet found. Open this link in MiniPay or a browser with a Celo wallet.");
  const [a] = await window.ethereum.request({ method: "eth_requestAccounts" });
  const hex = "0x" + CHAIN_ID.toString(16);
  const now = await window.ethereum.request({ method: "eth_chainId" });
  if (now !== hex) {
    try { await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] }); }
    catch (e: any) {
      if (e?.code !== 4902) throw e;
      await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{ chainId: hex, chainName: "Celo", nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 }, rpcUrls: ["https://forno.celo.org"], blockExplorerUrls: ["https://celoscan.io"] }] });
    }
  }
  return a as Address;
}

export const usdtBalance = (a: Address) => pub.readContract({ address: USDT, abi: erc20Abi, functionName: "balanceOf", args: [a] });

/** USD₮ transfer to the agent, with the invoice hash and the attribution tag appended to the calldata (ERC-20 ignores trailing bytes). */
export async function pay(from: Address, agent: Address, amount: bigint, invHash: Hex, code: string): Promise<Hex> {
  const w = createWalletClient({ account: from, chain: celo, transport: custom(window.ethereum) });
  const data = concat([encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [agent, amount] }), invHash, toDataSuffix(code) as Hex]);
  return w.sendTransaction({ account: from, to: USDT, data, chain: celo });
}
