// Stand-in for @coinbase/cdp-sdk: the Base Account SDK only uses it for server-side subscription charging, which Cashlink never calls.
export class CdpClient {
  constructor() { throw new Error("CdpClient is not available in Cashlink"); }
}
