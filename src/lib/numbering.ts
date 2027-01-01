import type { Invoice, Settings } from "./schema";

type NumberingSettings = Pick<Settings, "numberPrefix" | "numberPadding" | "nextNumber">;

/** The numeric part of an invoice number that follows the configured prefix. */
export function parseInvoiceNumber(number: string, prefix: string): number | null {
  if (!number.startsWith(prefix)) return null;
  const digits = number.slice(prefix.length);
  return /^\d{1,12}$/.test(digits) ? Number(digits) : null;
}

export function nextInvoiceNumber(
  settings: NumberingSettings,
  invoices: Pick<Invoice, "number">[],
): string {
  const highest = invoices.reduce(
    (max, invoice) => Math.max(max, parseInvoiceNumber(invoice.number, settings.numberPrefix) ?? 0),
    0,
  );
  const next = Math.max(settings.nextNumber, highest + 1);
  return settings.numberPrefix + String(next).padStart(settings.numberPadding, "0");
}
