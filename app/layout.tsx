import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cashlink",
  description: "Send one link. Get paid in dollars, receive your own currency. An agent on Celo converts on Textile FX and pays out in seconds.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="wrap">
          <header className="top">
            <a className="brand" href="/"><img src="/icon.svg" width={28} height={28} alt="" />Cashlink</a>
            <nav><a href="/">New link</a><a href="/activity">Activity</a><a href="/agent.json">Agent</a></nav>
          </header>
          {children}
          <footer>Runs on Celo mainnet · FX by Textile · agent identity on ERC-8004 · every transaction carries an ERC-8021 attribution tag</footer>
        </div>
      </body>
    </html>
  );
}
