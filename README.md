# Lost and Found Campus

A mobile-first, interactive NMU lost-and-found prototype. Its static site lives in `dist/` and can run on any ordinary static HTTP host.

## Run locally

From this folder, run `python -m http.server 8000 --directory dist` and open `http://localhost:8000` in a browser. No application dependencies or build step are required.

## Try a recovery

1. Continue with the prefilled NMU example `Amr223101258@Nmu.edu.eg`.
2. Open the 94% Smart Match and choose the found wallet. Enter `red` for the demo ownership answer.
3. Claim the item to see its pickup QR and PIN `8492`. Open Chat, try a quick reply, then verify the return with the PIN.
4. Use **Post**, switch to **I Found Something**, and enable **Allow WhatsApp contact** to preview finder opt-in.

Email format validation, ownership checks, messaging, AI suggestions, and reward redemption are prototype flows. Reports and profile changes are stored in the browser. The seeded WhatsApp link opens the contact picker. A found report with an opted-in international number opens a direct WhatsApp chat with a prefilled draft. WhatsApp sends the message only when the visitor chooses to send it there.
