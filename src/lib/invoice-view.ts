import { calculateInvoice } from "./calc";
import { readableTextOn } from "./color";
import { daysBetween, todayIso } from "./dates";
import { formatMoney, formatNumber, formatUnitPrice } from "./money";
import type { Invoice } from "./schema";

export interface PartyView {
  lines: string[];
  /** Email, phone and tax id, set slightly apart from the address lines. */
  details: string[];
}

export interface InvoiceRowView {
  id: string;
  name: string;
  description: string;
  quantity: string;
  unitPrice: string;
  tax: string;
  total: string;
}

/** Every string an invoice shows. The preview and the PDF both render this. */
export interface InvoiceView {
  paper: "LETTER" | "A4";
  accent: string;
  accentText: string;
  logo: string | null;
  senderName: string;
  heading: string;
  issued: string;
  due: string;
  from: PartyView;
  to: PartyView;
  taxLabel: string;
  rows: InvoiceRowView[];
  /** Widths in points of the quantity, unit price, tax and total columns. */
  columns: { quantity: number; unitPrice: number; tax: number; total: number };
  summary: { label: string; value: string }[];
  blocks: { title: string; body: string }[];
}

const present = (values: string[]) => values.map((v) => v.trim()).filter(Boolean);

function columnWidth(label: string, values: string[], minimum: number): number {
  const longest = Math.max(0, ...values.map((value) => value.length));
  return Math.max(minimum, label.length * 5.6 + 14, longest * 6.2 + 14);
}

export function buildInvoiceView(invoice: Invoice, logos: Record<string, string>): InvoiceView {
  const { sender, client, currency } = invoice;
  const { business } = sender;
  const totals = calculateInvoice(invoice);
  const money = (value: number) => formatMoney(value, currency);
  const taxLabel = sender.taxLabel.trim() || "Tax";

  const rows = invoice.items
    .map((item, index) => ({ item, amount: totals.lineAmounts[index] }))
    .filter(({ item, amount }) => item.name.trim() || item.description.trim() || amount !== 0)
    .map(({ item, amount }) => ({
      id: item.id,
      name: item.name.trim(),
      description: item.description.trim(),
      quantity: formatNumber(item.quantity),
      unitPrice: formatUnitPrice(item.unitPrice, currency),
      tax: item.taxRate > 0 ? `${formatNumber(item.taxRate)}%` : "",
      total: money(amount),
    }));

  const summary = [{ label: "Subtotal", value: money(totals.subtotal) }];
  if (totals.discount > 0) {
    const rate =
      invoice.discount.type === "percent" ? ` (${formatNumber(invoice.discount.value)}%)` : "";
    summary.push({ label: `Discount${rate}`, value: money(-totals.discount) });
  }
  summary.push({ label: taxLabel, value: money(totals.tax) });
  for (const extra of invoice.extras) {
    if (extra.amount === 0) continue;
    const isDeduction = extra.kind === "deduct";
    summary.push({
      label: extra.label.trim() || (isDeduction ? "Deduction" : "Extra"),
      value: money(isDeduction ? -extra.amount : extra.amount),
    });
  }
  summary.push({ label: "Total", value: money(totals.total) });

  return {
    paper: sender.paper,
    accent: sender.accent,
    accentText: readableTextOn(sender.accent),
    logo: (sender.logoId && logos[sender.logoId]) || null,
    senderName: business.name.trim() || business.contactName.trim(),
    heading: `Invoice: ${invoice.number}`,
    issued: `Issued on: ${invoice.issueDate}`,
    due: `Due by: ${invoice.dueDate}`,
    from: {
      lines: present([business.name, business.contactName, ...business.address.split("\n")]),
      details: present([
        business.email,
        business.phone,
        business.taxId && `Tax ID: ${business.taxId}`,
      ]),
    },
    to: {
      lines: client
        ? present([client.company, client.contactName, ...client.address.split("\n")])
        : [],
      details: client
        ? present([client.email, client.phone, client.taxId && `Tax ID: ${client.taxId}`])
        : [],
    },
    taxLabel,
    rows,
    columns: {
      quantity: columnWidth(
        "Quantity",
        rows.map((r) => r.quantity),
        57,
      ),
      unitPrice: columnWidth(
        "Unit Price",
        rows.map((r) => r.unitPrice),
        61,
      ),
      tax: columnWidth(
        taxLabel,
        rows.map((r) => r.tax),
        31,
      ),
      total: columnWidth(
        "Total",
        rows.map((r) => r.total),
        59,
      ),
    },
    summary,
    blocks: [
      { title: "Payment details", body: invoice.paymentDetails.trim() },
      { title: "Notes", body: invoice.notes.trim() },
      { title: "Terms", body: invoice.terms.trim() },
    ].filter((block) => block.body),
  };
}

export type DisplayStatus = Invoice["status"] | "overdue";

export function displayStatus(
  invoice: Pick<Invoice, "status" | "dueDate">,
  today = todayIso(),
): DisplayStatus {
  return invoice.status === "sent" && daysBetween(invoice.dueDate, today) > 0
    ? "overdue"
    : invoice.status;
}

export function clientLabel(client: Invoice["client"]): string {
  return client?.company.trim() || client?.contactName.trim() || "";
}

export function invoiceFileName(number: string): string {
  const safe = number
    .trim()
    .replace(/[^\p{L}\p{N}._-]+/gu, "-")
    .replace(/^[-.]+|-+$/g, "");
  return `Invoice-${safe || "draft"}.pdf`;
}
