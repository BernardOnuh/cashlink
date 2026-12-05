import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import WalletButton from "./wallet-button";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Cashlink",
  description: "Send one link. Your client pays in dollars, you receive your own currency. An agent on Celo converts on Textile FX and pays out in seconds.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Providers>
        <div className="wrap">
          <header className="top">
            <a className="brand" href="/"><img src="/icon.svg" width={30} height={30} alt="" />Cashlink</a>
            <div className="right"><nav><a href="/">Create</a><a href="/activity">Activity</a><a href="/agent.json">Agent</a></nav><WalletButton /></div>
          </header>
          {children}
          <footer>
            <span>Celo mainnet</span><span>FX by Textile</span><span>ERC-8004 agent identity</span><span>ERC-8021 tagged</span>
          </footer>
        </div>
        </Providers>
      </body>
    </html>
  );
}
