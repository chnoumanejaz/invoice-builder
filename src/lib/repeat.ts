import { addDays, daysBetween, nextMonthOn } from "./dates";
import { duplicateOf } from "./defaults";
import type { AppData, Invoice } from "./schema";

/** When the invoice after this one is due to be created, if it repeats. */
export function nextRepeatDate(invoice: Pick<Invoice, "issueDate" | "repeat">): string | null {
  return invoice.repeat && nextMonthOn(invoice.issueDate, invoice.repeat.day);
}

/** The next draft of a monthly series, dated for the month it belongs to. */
export function nextInSeries(previous: Invoice, data: AppData): Invoice | null {
  const issueDate = nextRepeatDate(previous);
  if (!issueDate) return null;
  const gap = Math.max(0, daysBetween(previous.issueDate, previous.dueDate));
  return {
    ...duplicateOf(previous, data),
    issueDate,
    dueDate: addDays(issueDate, gap),
    repeat: previous.repeat,
  };
}

export interface UpcomingInvoice {
  invoice: Invoice;
  date: string;
  isDue: boolean;
}

/** Every running series, the most urgent first. */
export function upcomingInvoices(invoices: Invoice[], today: string): UpcomingInvoice[] {
  return invoices
    .flatMap((invoice) => {
      const date = nextRepeatDate(invoice);
      return date ? [{ invoice, date, isDue: date <= today }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
