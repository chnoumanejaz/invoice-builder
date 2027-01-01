# Invoice Builder

Create, save and download invoices in the browser. There is no backend and no account: your
details, clients and invoices are kept in this browser's `localStorage`.

## Features  tgg

- Set up your details, logo, accent color, tax, currency, numbering and bank details once
- Saved clients and saved items, picked from a list
- Tax per line, discounts (percent or amount), and extras such as a bonus or a deduction
- Type a line's total and the unit price is worked out (200 over 15 days shows as 13.33)
- Live preview, PDF download with real text, and printing
- Draft, sent, paid and overdue tracking, with totals per currency
- Duplicate an invoice to get the next number with today's date
- Backup and restore as a JSON file

## Run it

Requires Node.js 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run build` | Writes the static site to `out/` |
| `npm test` | Unit tests for totals, numbering, dates and backups |
| `npm run typecheck` | Type check |
| `npm run lint` | Lint |

## Deploy

`npm run build` produces plain files in `out/`. Import the repository in Vercel, or upload `out/`
to any static host. The app must be served from the root of a domain or subdomain.

## Your data

- Data belongs to one browser on one device. Clearing browsing data deletes it, so use
  **Settings → Export backup** regularly. The same file moves your data to another device.
- Data is tied to the web address. Moving the app to a new domain needs a backup and restore.
- Each invoice keeps its own copy of your details and the client's, so later changes do not alter
  old invoices.

## How totals are calculated

Line amounts → subtotal → discount, spread across lines → tax per line on the discounted amount →
untaxed extras → total. Every step is rounded to the currency's smallest unit
(`src/lib/calc.ts`).

## Where things are

- `src/lib/schema.ts`: data shapes, also used to validate storage and backups
- `src/lib/store.ts`: the `localStorage` store
- `src/lib/invoice-view.ts`: every string on an invoice, shared by the two renderers
- `src/components/invoice/InvoicePreview.tsx` and `InvoicePdf.tsx`: screen and PDF renderers
- `src/components/editor/`: the invoice editor

## Limits

The bundled Lato font (SIL Open Font License, `public/fonts/OFL.txt`) covers Latin, Greek and
Cyrillic text. The editor warns when an invoice contains characters the PDF cannot show.
