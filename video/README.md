# Cashlink demo video

Remotion project. 1920×1080, 30 fps, ~68 s, original synthesised score.

```bash
npm install
# 1. capture the real UI (needs a local instance reading the sample store)
CASHLINK_STORE_FILE=$PWD/capture/demo-store.json npx next start -p 3301   # from the repo root
node capture/capture.mjs
# 2. music, then render + loudness master
npm run music
npm run render            # -> out/Cashlink_Demo.mp4
```

The create and pay screens are the live app. Until a real mainnet settlement exists, the settling / paid / activity
screens use sample records written by `capture.mjs`, and the video labels them "Sample settlement · mainnet run pending".
After the first real run, capture against the real store (port 3300) with `sample: false` and re-render.
