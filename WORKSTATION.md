# PrintDesk Pro on the workstation

PrintDesk Pro is the company's front end. Batsy (`~/elco/batsy`, package `batsy/shop/`) is the business itself:
orders, the virtual slicer (OrcaSlicer), the print queue, the printer, costs and failures, and the brain (the local
model, then Claude Code). Supabase isn't used any more (the Captions page aside).

People open `http://<workstation tailscale name>:3000` over Tailscale. Nobody signs in: Batsy looks up each
visitor's tailnet address. The workstation's own login is the admin; add staff in Settings → Team (or
`batsy shop staff add their-login@gmail.com Name`).

## Setup (once)
```sh
cd ~/elco/printdesk-pro
npm install
npm run build
# Batsy must have run once (it writes ~/.local/share/batsy/shop/proxy.key)
cp deploy/printdesk.service ~/.config/systemd/user/
systemctl --user daemon-reload && systemctl --user enable --now printdesk
# optional: bring the old Supabase orders and price list into Batsy
batsy shop import-supabase --env ~/elco/printdesk-pro/.env
```
Development: `npm run dev` (http://localhost:3000, hot reload). Check it: `journalctl --user -u printdesk -f`.

## How it fits
`server.mjs` serves the Next app and proxies `/api/batsy/*` to Batsy's `/api/shop/*` on port 8765, adding the
proxy key and the visitor's real socket address (a header a browser sends is thrown away).
