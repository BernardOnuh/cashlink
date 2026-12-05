"use client";
// Browser-side helpers for the payment. The wallet itself comes from wagmi / RainbowKit (lib/wagmi.ts).
import { createPublicClient, encodeFunctionData, erc20Abi, http, concat, type Address, type Hex } from "viem";
import { celo } from "viem/chains";
import { toDataSuffix } from "@celo/attribution-tags";
import { RPC, USDT } from "./config";

export const pub = createPublicClient({ chain: celo, transport: http(RPC) });
export const usdtBalance = (a: Address) => pub.readContract({ address: USDT, abi: erc20Abi, functionName: "balanceOf", args: [a] });

/** Calldata for the client's payment: USD₮ transfer to the agent + invoice hash + ERC-8021 attribution tag (ERC-20 ignores trailing bytes). */
export const payData = (agent: Address, amount: bigint, invHash: Hex, code: string): Hex =>
  concat([encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [agent, amount] }), invHash, toDataSuffix(code) as Hex]);
