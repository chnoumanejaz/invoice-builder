# Invoice Builder

Create, save and download invoices in the browser. There is no backend and no account: your
details, clients and invoices are kept in this browser's `localStorage`, encrypted with a password
you choose.

## Features  tgg

- Set up your details, logo, accent color, tax, currency, numbering and bank details once
- Saved clients and saved items, picked from a list
- Tax per line, discounts (percent or amount), and extras such as a bonus or a deduction
- Type a line's total and the unit price is worked out (200 over 15 days shows as 13.33)
- Live preview, PDF download with real text, and printing
- Draft, sent, paid and overdue tracking, with totals per currency
- Duplicate an invoice to get the next number with today's date
- Monthly repeat: the next invoice waits on the dashboard, ready to create in one click
- Password lock, light and dark themes, and layouts for phone, tablet and desktop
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
- Backup files are **not** encrypted, so that they still help if you forget your password.
- Each invoice keeps its own copy of your details and the client's, so later changes do not alter
  old invoices.

## The password

- The password (at least 4 characters) is stretched with PBKDF2 (600,000 rounds) into an AES-256-GCM
  key. Only encrypted data is written to `localStorage`, and the password itself is never stored.
- The tab remembers the derived key in `sessionStorage`, so a reload does not ask again. Closing the
  tab or pressing **Lock** does.
- It cannot be reset. Without it, the only way back is to erase everything and restore a backup.
- A four-digit password stops people who open the site in your browser. Someone who copies the
  browser's files could try every four-digit code within hours, so use a longer one if that matters.
- Each browser has its own password and its own data. Visitors to the site see neither yours nor
  each other's.

## How totals are calculated

Line amounts → subtotal → discount, spread across lines → tax per line on the discounted amount →
untaxed extras → total. Every step is rounded to the currency's smallest unit
(`src/lib/calc.ts`). Unit prices keep every decimal you enter for the calculation, and are cut to the
currency's decimals when printed: 30 × 41.6666 prints as 41.66 with a total of 1,250.00.

## Where things are

- `src/lib/schema.ts`: data shapes, also used to validate storage and backups
- `src/lib/store.ts`: the in-memory store and its actions
- `src/lib/vault.ts` and `crypto.ts`: password, encryption, and saving to `localStorage`
- `src/lib/invoice-view.ts`: every string on an invoice, shared by the two renderers
- `src/components/invoice/InvoicePreview.tsx` and `InvoicePdf.tsx`: screen and PDF renderers
- `src/components/editor/`: the invoice editor

## Limits

Encryption needs a secure page, so host the app over https (`localhost` also works).

Invoices use the bundled Lato font and the app uses Onest, both under the SIL Open Font License
(`src/fonts/`). Lato covers Latin, Greek and
Cyrillic text. The editor warns when an invoice contains characters the PDF cannot show.
