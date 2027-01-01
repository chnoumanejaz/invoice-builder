import { calculateInvoice } from "./calc";
import { displayStatus } from "./invoice-view";
import type { Invoice } from "./schema";

export interface CurrencySummary {
  currency: string;
  /** Sent and not yet paid, including overdue. */
  outstanding: number;
  outstandingCount: number;
  overdue: number;
  overdueCount: number;
  /** Paid during the year of `today`. */
  paid: number;
  paidCount: number;
}

/** One row per currency, since amounts in different currencies never mix. */
export function summarizeByCurrency(invoices: Invoice[], today: string): CurrencySummary[] {
  const rows = new Map<string, CurrencySummary>();
  for (const invoice of invoices) {
    if (invoice.status === "draft") continue;
    const row = rows.get(invoice.currency) ?? {
      currency: invoice.currency,
      outstanding: 0,
      outstandingCount: 0,
      overdue: 0,
      overdueCount: 0,
      paid: 0,
      paidCount: 0,
    };
    rows.set(invoice.currency, row);
    const { total } = calculateInvoice(invoice);
    if (invoice.status === "paid") {
      if (invoice.paidDate?.slice(0, 4) === today.slice(0, 4)) {
        row.paid += total;
        row.paidCount += 1;
      }
      continue;
    }
    row.outstanding += total;
    row.outstandingCount += 1;
    if (displayStatus(invoice, today) === "overdue") {
      row.overdue += total;
      row.overdueCount += 1;
    }
  }
  return [...rows.values()].sort((a, b) => a.currency.localeCompare(b.currency));
}
