import { getCurrency, roundTo } from "./money";
import type { Invoice, LineItem } from "./schema";

export interface InvoiceTotals {
  /** Pre-tax, pre-discount amount of each line, in the order of `items`. */
  lineAmounts: number[];
  subtotal: number;
  discount: number;
  tax: number;
  extras: number;
  total: number;
}

type Calculable = Pick<Invoice, "items" | "discount" | "extras" | "currency">;

/**
 * subtotal → discount (spread across lines) → tax per line on the discounted
 * amount → untaxed extras → total. Works in whole minor units (cents) so the
 * printed figures always add up.
 */
export function calculateInvoice(invoice: Calculable): InvoiceTotals {
  const { decimals } = getCurrency(invoice.currency);
  const factor = 10 ** decimals;
  const toMinor = (value: number) => Math.round(roundTo(value, decimals) * factor);

  const lines = invoice.items.map((item) => toMinor(item.quantity * item.unitPrice));
  const subtotal = sum(lines);

  const requested =
    invoice.discount.type === "percent"
      ? roundTo((subtotal * invoice.discount.value) / 100, 0)
      : toMinor(invoice.discount.value);
  const discount = Math.min(Math.max(requested, 0), subtotal);

  let running = 0;
  let allocated = 0;
  let tax = 0;
  lines.forEach((line, index) => {
    running += line;
    // Cumulative rounding makes the per-line shares add up to the discount.
    const allocatedSoFar = subtotal === 0 ? 0 : roundTo((discount * running) / subtotal, 0);
    const taxable = line - (allocatedSoFar - allocated);
    allocated = allocatedSoFar;
    tax += roundTo((taxable * invoice.items[index].taxRate) / 100, 0);
  });

  const extras = sum(
    invoice.extras.map((extra) => toMinor(extra.amount) * (extra.kind === "deduct" ? -1 : 1)),
  );

  return {
    lineAmounts: lines.map((line) => line / factor),
    subtotal: subtotal / factor,
    discount: discount / factor,
    tax: tax / factor,
    extras: extras / factor,
    total: (subtotal - discount + tax + extras) / factor,
  };
}

/** The unit price that makes a line come to `total`, e.g. 200 over 15 days. */
export function withLineTotal(item: LineItem, total: number): LineItem {
  const quantity = item.quantity > 0 ? item.quantity : 1;
  return { ...item, quantity, unitPrice: total / quantity };
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}
