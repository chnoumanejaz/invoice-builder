import { addDays, daysBetween, todayIso } from "./dates";
import { newId } from "./id";
import { nextInvoiceNumber } from "./numbering";
import type { AppData, Client, Invoice, LineItem, SavedItem, Sender, Settings } from "./schema";

export const DEFAULT_ACCENT = "#d9dee2";

export function emptyData(): AppData {
  return {
    settings: {
      business: { name: "", contactName: "", email: "", phone: "", address: "", taxId: "" },
      logoId: null,
      accent: DEFAULT_ACCENT,
      paper: "LETTER",
      taxLabel: "Tax",
      numberPrefix: "",
      numberPadding: 4,
      nextNumber: 1,
      currency: "USD",
      taxRate: 0,
      termsDays: 14,
      paymentDetails: "",
      notes: "",
      terms: "",
    },
    logos: {},
    clients: [],
    savedItems: [],
    invoices: [],
  };
}

export function emptyClient(): Client {
  return {
    id: newId(),
    company: "",
    contactName: "",
    email: "",
    phone: "",
    address: "",
    taxId: "",
    currency: null,
    termsDays: null,
  };
}

export function emptySavedItem(): SavedItem {
  return { id: newId(), name: "", description: "", unitPrice: 0, taxRate: null };
}

export function newLineItem(taxRate: number, saved?: SavedItem): LineItem {
  return {
    id: newId(),
    name: saved?.name ?? "",
    description: saved?.description ?? "",
    quantity: 1,
    unitPrice: saved?.unitPrice ?? 0,
    taxRate: saved?.taxRate ?? taxRate,
  };
}

export function senderFrom(settings: Settings): Sender {
  const { business, logoId, accent, paper, taxLabel } = settings;
  return { business: { ...business }, logoId, accent, paper, taxLabel };
}

export function newInvoice(data: AppData): Invoice {
  const { settings, invoices } = data;
  const issueDate = todayIso();
  return {
    id: newId(),
    number: nextInvoiceNumber(settings, invoices),
    status: "draft",
    issueDate,
    dueDate: addDays(issueDate, settings.termsDays),
    paidDate: null,
    currency: settings.currency,
    sender: senderFrom(settings),
    client: null,
    items: [newLineItem(settings.taxRate)],
    discount: { type: "percent", value: 0 },
    extras: [],
    paymentDetails: settings.paymentDetails,
    notes: settings.notes,
    terms: settings.terms,
    createdAt: Date.now(),
    repeat: null,
  };
}

/** A new draft with today's date, the next number and current saved details. */
export function duplicateOf(invoice: Invoice, data: AppData): Invoice {
  const issueDate = todayIso();
  const gap = Math.max(0, daysBetween(invoice.issueDate, invoice.dueDate));
  return {
    ...invoice,
    id: newId(),
    number: nextInvoiceNumber(data.settings, data.invoices),
    status: "draft",
    issueDate,
    dueDate: addDays(issueDate, gap),
    paidDate: null,
    sender: senderFrom(data.settings),
    client: data.clients.find((client) => client.id === invoice.client?.id) ?? invoice.client,
    items: invoice.items.map((item) => ({ ...item, id: newId() })),
    extras: invoice.extras.map((extra) => ({ ...extra, id: newId() })),
    createdAt: Date.now(),
    repeat: null,
  };
}

/** A draft nobody has filled in yet; reused instead of piling up new ones. */
export function isBlankDraft(invoice: Invoice): boolean {
  return (
    invoice.status === "draft" &&
    !invoice.client &&
    invoice.extras.length === 0 &&
    invoice.items.every((item) => !item.name && !item.description && item.unitPrice === 0)
  );
}
