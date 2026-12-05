"use client";
import { ConnectButton } from "@rainbow-me/rainbowkit";

/** Header wallet pill: "Connect wallet" → wallet list; once connected, the address (tap for account / disconnect). */
export default function WalletButton() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openConnectModal, openAccountModal, openChainModal, mounted }) => {
        if (!mounted) return <span className="wallet-pill" style={{ opacity: 0 }}>Connect</span>;
        if (!account) return <button className="wallet-pill" onClick={openConnectModal}>Connect wallet</button>;
        if (chain?.unsupported) return <button className="wallet-pill warn" onClick={openChainModal}>Switch to Celo</button>;
        return <button className="wallet-pill on" onClick={openAccountModal}><i />{account.displayName}</button>;
      }}
    </ConnectButton.Custom>
  );
}
