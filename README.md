# Lost and Found Campus

A mobile-first, interactive NMU lost-and-found prototype. Its static site lives in `dist/` and can run on any ordinary static HTTP host.

## Run locally

From this folder, run `python dev_server.py --port 8765` and open `http://127.0.0.1:8765/`. No application dependencies or build step are required.

The local server also exposes `http://127.0.0.1:8765/figma-sheet` for full-page html.to.design capture. `figma-tokens.json` is the Tokens Studio token set in W3C DTCG format.

## Try a recovery

1. Continue with the prefilled NMU example `Amr223101258@Nmu.edu.eg`.
2. Open Smart Matches and choose the example wallet match. Enter `red` for the demo ownership answer.
3. Claim the item to see its pickup QR and PIN `8492`. Open Chat, try a quick reply, then verify the return with the PIN.
4. Use **Post**, switch to **I Found Something**, and enable **Allow WhatsApp contact** to preview finder opt-in.

Smart Matches compares open lost and found reports using item details, location, time, and photos when available. Upload an image from your gallery or camera. The app analyzes the image locally and can suggest a title, category, and color for you to review. Similarity scores help you shortlist reports for the ownership check.

Email format validation, ownership checks, messaging, and reward redemption are prototype flows. Reports and profile changes are stored in the browser. The seeded WhatsApp link opens the contact picker. A found report with an opted-in international number opens a direct WhatsApp chat with a prefilled draft. WhatsApp sends the message only when the visitor chooses to send it there.
