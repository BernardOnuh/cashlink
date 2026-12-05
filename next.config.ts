import type { NextConfig } from "next";

// The Base Account SDK (pulled in by wagmi's connectors) imports @coinbase/cdp-sdk only for server-side subscription
// charging, which in turn needs optional x402 packages. Cashlink never uses it, so it resolves to a small stand-in.
const config: NextConfig = {
  turbopack: { resolveAlias: { "@coinbase/cdp-sdk": "./lib/stubs/cdp-sdk.js" } },
};
export default config;
