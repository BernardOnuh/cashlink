import CreateLink from "./create-link";

export default function Home() {
  return (
    <main className="hero">
      <span className="eyebrow"><i />Live on Celo · converts on Textile FX</span>
      <h1>Bill in dollars.<br /><em>Get paid in your own currency.</em></h1>
      <p className="lede">
        Make a link, send it to your client. They pay in USD₮ from any Celo wallet, and the Cashlink agent lands it in your wallet as
        naira, reais, pesos or rupiah, usually in under a minute.
      </p>
      <CreateLink />
      <section className="features">
        <div><b>No sign-up</b><p>The invoice lives inside the link. Nothing to register, nothing stored about you.</p></div>
        <div><b>Sealed to you</b><p>Each payment carries the invoice’s fingerprint, so it can only ever reach your wallet.</p></div>
        <div><b>Never stuck</b><p>If no market maker quotes your currency at that moment, you’re paid in USD₮ instead.</p></div>
      </section>
    </main>
  );
}
