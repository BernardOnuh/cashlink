"use client";
import "@rainbow-me/rainbowkit/styles.css";
import { useEffect, useState } from "react";
import { RainbowKitProvider, lightTheme, darkTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useConnect, useAccount } from "wagmi";
import { injected } from "wagmi/connectors";
import { wagmiConfig } from "@/lib/wagmi";

const queryClient = new QueryClient();

/** Inside MiniPay there is exactly one wallet and it is already unlocked: connect it silently, no modal. */
function MiniPayAutoConnect() {
  const { connect } = useConnect();
  const { isConnected } = useAccount();
  useEffect(() => {
    if (!isConnected && typeof window !== "undefined" && (window as any).ethereum?.isMiniPay) connect({ connector: injected() });
  }, [isConnected, connect]);
  return null;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)");
    setDark(m.matches);
    const f = (e: MediaQueryListEvent) => setDark(e.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const opts = { accentColor: dark ? "#3fd18b" : "#0b6b45", accentColorForeground: dark ? "#04170e" : "#f6fff9", borderRadius: "large" as const, fontStack: "system" as const };
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={dark ? darkTheme(opts) : lightTheme(opts)} modalSize="compact" appInfo={{ appName: "Cashlink", learnMoreUrl: "https://docs.celo.org/home/wallets" }}>
          <MiniPayAutoConnect />
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
