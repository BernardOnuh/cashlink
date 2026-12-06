#!/usr/bin/env bash
# Narration, one file per scene, via ElevenLabs (premade "Brian" voice). Key is read from ~/.elevenlabs_key2, never printed.
#   bash scripts/vo.sh   (delete public/vo/vN.mp3 to regenerate a line)
set -euo pipefail
cd "$(dirname "$0")/.."
KEY=$(tr -d '[:space:]' < ~/.elevenlabs_key2)
VOICE=${VOICE:-nPczCjzI2devNBz1zQrb}
lines=(
  "You did the work. Your client pays in dollars. But you live in your own currency."
  "Meet Cashlink. Bill in dollars. Get paid in your own currency."
  "Enter the amount, pick your currency, and add your wallet. The preview shows a live Textile F X quote, so you know exactly what you'll receive. Then share one link. No sign-up needed."
  "Your client opens the link and pays in U S D T, from MiniPay, Valora, MetaMask, or hundreds more wallets over WalletConnect. The payment is sealed to your invoice."
  "Then the Cashlink agent takes over. It verifies the payment, converts it at a firm quote on Textile F X, and sends the local stablecoin straight to your wallet. Three transactions on Celo, in about a minute."
  "Done. The money is in your wallet, and the payment page becomes your receipt."
  "Every settlement is public, and verifiable on chain."
  "Cashlink. Bill in dollars. Get paid in your own currency."
)
mkdir -p public/vo
for i in "${!lines[@]}"; do
  n=$((i+1)); f=public/vo/v$n.mp3
  [ -s "$f" ] && continue
  body=$(python3 -c 'import json,sys; print(json.dumps({"text":sys.argv[1],"model_id":"eleven_multilingual_v2","voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.3,"use_speaker_boost":True}}))' "${lines[$i]}")
  code=$(curl -s -o "$f" -w "%{http_code}" -X POST "https://api.elevenlabs.io/v1/text-to-speech/$VOICE?output_format=mp3_44100_128" \
    -H "xi-api-key: $KEY" -H "Content-Type: application/json" --data-binary "$body")
  echo "v$n $code"; [ "$code" = 200 ] || { head -c 300 "$f"; echo; rm -f "$f"; exit 1; }
done
for f in public/vo/v*.mp3; do printf "%s " "$f"; npx remotion ffprobe -v error -show_entries format=duration -of csv=p=0 "$f"; done
