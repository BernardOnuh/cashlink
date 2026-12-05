import CreateLink from "./create-link";

export default function Home() {
  return (
    <main>
      <h1>Invoice in dollars.<br />Get paid in your own currency.</h1>
      <p className="lede">
        Make a Cashlink and send it to your client. They pay in USD₮ from any Celo wallet. The Cashlink agent converts the payment on
        Textile FX and lands it in your wallet as local money, usually in under a minute.
      </p>
      <div className="grid">
        <CreateLink />
        <div className="card">
          <h2>How it works</h2>
          <ul className="steps">
            <li><span className="n">1</span><div>You make a link<small>Your name, wallet, currency and the amount in USD. Nothing is stored: the invoice lives in the link.</small></div></li>
            <li><span className="n">2</span><div>Your client pays in USD₮<small>One transaction from MiniPay or any Celo wallet, sealed to this exact invoice.</small></div></li>
            <li><span className="n">3</span><div>The agent converts on Textile FX<small>A firm quote from live market makers, settled on Celo.</small></div></li>
            <li><span className="n">4</span><div>You receive local stablecoins<small>cNGN, wBRL, wMXN, wCOP, wARS or IDRX, straight to your wallet, with a receipt you can share.</small></div></li>
          </ul>
          <p className="hint">If no market maker is quoting your currency at that moment, you are paid in USD₮ instead, so a payment never gets stuck.</p>
        </div>
      </div>
    </main>
  );
}
