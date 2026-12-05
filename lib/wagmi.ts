"use client";
// Wallet options shown in the Connect modal. WalletConnect powers the mobile wallets (QR on desktop, deep link on phones).
import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  valoraWallet, metaMaskWallet, trustWallet, okxWallet, coinbaseWallet, rainbowWallet,
  binanceWallet, bitgetWallet, rabbyWallet, walletConnectWallet, injectedWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http } from "wagmi";
import { celo } from "wagmi/chains";

export const WC_PROJECT_ID = process.env.NEXT_PUBLIC_WC_PROJECT_ID || "";

const connectors = connectorsForWallets(
  [
    { groupName: "Popular on Celo", wallets: [valoraWallet, metaMaskWallet, trustWallet, okxWallet] },
    { groupName: "More wallets", wallets: [coinbaseWallet, rainbowWallet, binanceWallet, bitgetWallet, rabbyWallet, walletConnectWallet, injectedWallet] },
  ],
  { appName: "Cashlink", appDescription: "Bill in dollars, get paid in your own currency", appUrl: "https://cashlink.app", appIcon: "/icon.svg", projectId: WC_PROJECT_ID || "00000000000000000000000000000000" },
);

export const wagmiConfig = createConfig({
  chains: [celo],
  connectors,
  transports: { [celo.id]: http(process.env.NEXT_PUBLIC_CELO_RPC || "https://forno.celo.org") },
  ssr: true,
});
