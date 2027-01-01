import { z } from "zod";
import { isIsoDate } from "./dates";

const MAX_AMOUNT = 1e12;

const text = z.string().max(5000);
const id = z.string().min(1).max(100);
const isoDate = z.string().refine(isIsoDate, "Expected a YYYY-MM-DD date");
const amount = z.number().min(0).max(MAX_AMOUNT);
const taxRate = z.number().min(0).max(100);
const days = z.number().int().min(0).max(3650);
const currency = z.string().regex(/^[A-Z]{3}$/);
const logoData = z
  .string()
  .max(1_000_000)
  .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/);

export const businessSchema = z.object({
  name: text,
  contactName: text,
  email: text,
  phone: text,
  address: text,
  taxId: text,
});

/** Everything about the sender that an invoice keeps its own copy of. */
export const senderSchema = z.object({
  business: businessSchema,
  logoId: id.nullable(),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  paper: z.enum(["LETTER", "A4"]),
  taxLabel: text,
});

export const settingsSchema = senderSchema.extend({
  numberPrefix: z.string().max(40),
  numberPadding: z.number().int().min(1).max(10),
  nextNumber: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  currency,
  taxRate,
  termsDays: days,
  paymentDetails: text,
  notes: text,
  terms: text,
});

export const clientSchema = z.object({
  id,
  company: text,
  contactName: text,
  email: text,
  phone: text,
  address: text,
  taxId: text,
  /** null means "use the default from settings". */
  currency: currency.nullable(),
  termsDays: days.nullable(),
});

export const savedItemSchema = z.object({
  id,
  name: text,
  description: text,
  unitPrice: amount,
  taxRate: taxRate.nullable(),
});

export const lineItemSchema = z.object({
  id,
  name: text,
  description: text,
  quantity: amount,
  unitPrice: amount,
  taxRate,
});

export const extraSchema = z.object({
  id,
  kind: z.enum(["add", "deduct"]),
  label: text,
  amount,
});

export const invoiceSchema = z.object({
  id,
  number: z.string().max(60),
  status: z.enum(["draft", "sent", "paid"]),
  issueDate: isoDate,
  dueDate: isoDate,
  paidDate: isoDate.nullable(),
  currency,
  sender: senderSchema,
  client: clientSchema.nullable(),
  items: z.array(lineItemSchema).max(1000),
  discount: z.object({ type: z.enum(["percent", "fixed"]), value: amount }),
  extras: z.array(extraSchema).max(100),
  paymentDetails: text,
  notes: text,
  terms: text,
  createdAt: z.number(),
  /**
   * Set on the newest invoice of a monthly series. `day` is the wanted day of
   * the month, so a series on the 31st returns to the 31st after February.
   * Defaulted because data saved before this feature does not have it.
   */
  repeat: z
    .object({ day: z.number().int().min(1).max(31) })
    .nullable()
    .default(null),
});

export const dataSchema = z.object({
  settings: settingsSchema,
  /** Logos live once here and are referenced by id, to spare storage space. */
  logos: z.record(id, logoData),
  clients: z.array(clientSchema),
  savedItems: z.array(savedItemSchema),
  invoices: z.array(invoiceSchema),
});

export type Business = z.infer<typeof businessSchema>;
export type Sender = z.infer<typeof senderSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type Client = z.infer<typeof clientSchema>;
export type SavedItem = z.infer<typeof savedItemSchema>;
export type LineItem = z.infer<typeof lineItemSchema>;
export type Extra = z.infer<typeof extraSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type InvoiceStatus = Invoice["status"];
export type AppData = z.infer<typeof dataSchema>;
