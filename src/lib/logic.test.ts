import { describe, expect, it } from "vitest";
import { parseBackup, serializeBackup } from "./backup";
import { calculateInvoice, withLineTotal } from "./calc";
import { readableTextOn } from "./color";
import { addDays, daysBetween, isIsoDate } from "./dates";
import { duplicateOf, emptyData, isBlankDraft, newInvoice, newLineItem } from "./defaults";
import { unprintableCharacters } from "./font-coverage";
import { buildInvoiceView, displayStatus, invoiceFileName } from "./invoice-view";
import {
  CURRENCIES,
  formatExactPrice,
  formatMoney,
  formatUnitPrice,
  parseNumber,
  roundTo,
} from "./money";
import { nextInvoiceNumber } from "./numbering";
import { nextInSeries, upcomingInvoices } from "./repeat";
import { dataSchema, type Extra, type Invoice, type LineItem } from "./schema";

const line = (quantity: number, unitPrice: number, taxRate = 0): LineItem => ({
  ...newLineItem(taxRate),
  name: "Work",
  quantity,
  unitPrice,
});
const extra = (kind: Extra["kind"], label: string, amount: number): Extra => ({
  id: label,
  kind,
  label,
  amount,
});
const invoice = (patch: Partial<Invoice>): Invoice => ({ ...newInvoice(emptyData()), ...patch });

describe("calculateInvoice", () => {
  it("reproduces the sample invoice: 15 x 13.33 shown, 200.00 total", () => {
    const item = withLineTotal(line(15, 0), 200);
    const view = buildInvoiceView(invoice({ items: [item] }), {});
    expect(view.rows[0]).toMatchObject({
      quantity: "15",
      unitPrice: "$ 13.33",
      tax: "",
      total: "$ 200.00",
    });
    expect(view.summary).toEqual([
      { label: "Subtotal", value: "$ 200.00" },
      { label: "Tax", value: "$ 0.00" },
      { label: "Total", value: "$ 200.00" },
    ]);
  });

  it("prints 41.66 but calculates with 41.6666", () => {
    const view = buildInvoiceView(invoice({ items: [line(30, 41.6666)] }), {});
    expect(view.rows[0]).toMatchObject({ unitPrice: "$ 41.66", total: "$ 1,250.00" });
  });

  it("taxes each line on its discounted amount", () => {
    const totals = calculateInvoice(
      invoice({
        items: [line(1, 100, 10), line(1, 300, 0)],
        discount: { type: "percent", value: 10 },
      }),
    );
    expect(totals).toMatchObject({ subtotal: 400, discount: 40, tax: 9, total: 369 });
  });

  it("spreads an indivisible fixed discount without losing a cent", () => {
    const totals = calculateInvoice(
      invoice({
        items: [line(1, 1, 100), line(1, 1, 100), line(1, 1, 100)],
        discount: { type: "fixed", value: 1 },
      }),
    );
    // At 100% tax the tax equals the taxable base, so shares must sum to 1.00.
    expect(totals).toMatchObject({ subtotal: 3, discount: 1, tax: 2, total: 4 });
  });

  it("never discounts more than the subtotal", () => {
    const totals = calculateInvoice(
      invoice({ items: [line(1, 50, 20)], discount: { type: "fixed", value: 80 } }),
    );
    expect(totals).toMatchObject({ discount: 50, tax: 0, total: 0 });
  });

  it("adds a bonus and subtracts a deduction after tax", () => {
    const source = invoice({
      items: [line(1, 100, 10)],
      extras: [extra("add", "Bonus", 50), extra("deduct", "Advance", 20)],
    });
    expect(calculateInvoice(source)).toMatchObject({ tax: 10, extras: 30, total: 140 });
    expect(buildInvoiceView(source, {}).summary.slice(2)).toEqual([
      { label: "Bonus", value: "$ 50.00" },
      { label: "Advance", value: "-$ 20.00" },
      { label: "Total", value: "$ 140.00" },
    ]);
  });

  it("rounds to whole units for currencies without decimals", () => {
    const totals = calculateInvoice(invoice({ currency: "JPY", items: [line(3, 33.5, 10)] }));
    expect(totals).toMatchObject({ subtotal: 101, tax: 10, total: 111 });
  });

  it("handles an invoice with no lines", () => {
    expect(calculateInvoice(invoice({ items: [] }))).toMatchObject({ subtotal: 0, total: 0 });
  });
});

describe("money", () => {
  it("rounds half up despite float noise", () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(-1.005, 2)).toBe(-1.01);
    expect(roundTo(2.675, 2)).toBe(2.68);
    expect(Object.is(roundTo(-0.001, 2), 0)).toBe(true);
  });

  it("formats amounts", () => {
    expect(formatMoney(1234567.5, "USD")).toBe("$ 1,234,567.50");
    expect(formatMoney(1200, "JPY")).toBe("¥ 1,200");
    expect(formatMoney(1.5, "KWD")).toBe("KWD 1.500");
  });

  it("cuts printed unit prices to two decimals without rounding up", () => {
    expect(formatUnitPrice(41.6666, "USD")).toBe("$ 41.66");
    expect(formatUnitPrice(1250 / 30, "USD")).toBe("$ 41.66");
    expect(formatUnitPrice(200 / 15, "USD")).toBe("$ 13.33");
    expect(formatUnitPrice(40, "USD")).toBe("$ 40.00");
    expect(formatUnitPrice(1234.5, "USD")).toBe("$ 1,234.50");
  });

  it("never loses a cent from an exact price", () => {
    for (let cents = 0; cents <= 20000; cents++) {
      const text = formatUnitPrice(cents / 100, "USD").replace(/[$ ,]/g, "");
      expect(text).toBe((cents / 100).toFixed(2));
    }
  });

  it("shows the price as entered inside the app", () => {
    expect(formatExactPrice(41.6666, "USD")).toBe("$ 41.6666");
    expect(formatExactPrice(40, "USD")).toBe("$ 40.00");
  });

  it.each([
    ["", 0],
    ["1,234.50", 1234.5],
    ["1.234,50", 1234.5],
    ["13,5", 13.5],
    ["1,234", 1234],
    ["1 234", 1234],
    [".5", 0.5],
    ["5.", 5],
    ["-3", -3],
    ["abc", null],
    ["1.2.3", null],
    ["1e5", null],
  ])("parses %j as %j", (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });
});

describe("numbering", () => {
  const settings = { numberPrefix: "", numberPadding: 4, nextNumber: 1 };

  it("follows the highest existing number and keeps the padding", () => {
    expect(nextInvoiceNumber(settings, [])).toBe("0001");
    expect(nextInvoiceNumber(settings, [{ number: "0002" }, { number: "0001" }])).toBe("0003");
    expect(nextInvoiceNumber(settings, [{ number: "9999" }])).toBe("10000");
  });

  it("only counts numbers with the same prefix", () => {
    const prefixed = { ...settings, numberPrefix: "INV-", nextNumber: 5 };
    expect(nextInvoiceNumber(prefixed, [{ number: "0099" }, { number: "INV-draft" }])).toBe(
      "INV-0005",
    );
  });
});

describe("dates", () => {
  it("crosses months, leap days and years", () => {
    expect(addDays("2026-03-01", 2)).toBe("2026-03-03");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-03-01", "2026-03-31")).toBe(30);
  });

  it("rejects impossible dates", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("")).toBe(false);
    expect(isIsoDate("2026-02-28")).toBe(true);
  });
});

describe("invoices", () => {
  it("is overdue only once sent and past the due date", () => {
    const due = "2026-03-03";
    expect(displayStatus({ status: "sent", dueDate: due }, "2026-03-03")).toBe("sent");
    expect(displayStatus({ status: "sent", dueDate: due }, "2026-03-04")).toBe("overdue");
    expect(displayStatus({ status: "draft", dueDate: due }, "2026-03-04")).toBe("draft");
    expect(displayStatus({ status: "paid", dueDate: due }, "2026-03-04")).toBe("paid");
  });

  it("duplicates as a fresh draft with the next number and the same terms", () => {
    const original = invoice({
      number: "0002",
      status: "paid",
      paidDate: "2026-03-02",
      issueDate: "2026-03-01",
      dueDate: "2026-03-03",
      items: [line(1, 10)],
    });
    const copy = duplicateOf(original, { ...emptyData(), invoices: [original] });
    expect(copy).toMatchObject({ number: "0003", status: "draft", paidDate: null });
    expect(daysBetween(copy.issueDate, copy.dueDate)).toBe(2);
    expect(copy.id).not.toBe(original.id);
    expect(copy.items[0].id).not.toBe(original.items[0].id);
  });

  it("recognises untouched drafts", () => {
    expect(isBlankDraft(invoice({}))).toBe(true);
    expect(isBlankDraft(invoice({ items: [line(1, 10)] }))).toBe(false);
  });

  it("makes safe file names", () => {
    expect(invoiceFileName("0002")).toBe("Invoice-0002.pdf");
    expect(invoiceFileName("../2026/01")).toBe("Invoice-2026-01.pdf");
    expect(invoiceFileName(" ")).toBe("Invoice-draft.pdf");
  });
});

describe("monthly repeat", () => {
  const monthly = invoice({
    number: "0001",
    issueDate: "2026-01-31",
    dueDate: "2026-02-02",
    items: [line(1, 10)],
    repeat: { day: 31 },
  });

  it("follows month lengths and returns to the original day", () => {
    const data = { ...emptyData(), invoices: [monthly] };
    const february = nextInSeries(monthly, data)!;
    expect(february).toMatchObject({
      number: "0002",
      status: "draft",
      issueDate: "2026-02-28",
      dueDate: "2026-03-02",
      repeat: { day: 31 },
    });
    expect(nextInSeries(february, data)!.issueDate).toBe("2026-03-31");
    expect(nextInSeries({ ...monthly, issueDate: "2026-12-31" }, data)!.issueDate).toBe(
      "2027-01-31",
    );
  });

  it("offers an invoice from its date onwards", () => {
    const isDue = (today: string) => upcomingInvoices([monthly, invoice({})], today)[0].isDue;
    expect(isDue("2026-02-27")).toBe(false);
    expect(isDue("2026-02-28")).toBe(true);
  });

  it("is not copied by a manual duplicate", () => {
    expect(duplicateOf(monthly, emptyData()).repeat).toBeNull();
    expect(nextInSeries({ ...monthly, repeat: null }, emptyData())).toBeNull();
  });
});

describe("font coverage", () => {
  const warningsFor = (notes: string) =>
    unprintableCharacters(buildInvoiceView(invoice({ notes }), {}));

  it("reports only what the PDF would drop", () => {
    expect(warningsFor("Zoë Łukasz – Ωμέγα Привет\nline two\t“ok”")).toEqual([]);
    expect(warningsFor("北京 北 🎉")).toEqual(["北", "京", "🎉"]);
  });

  it("covers every currency symbol offered", () => {
    expect(warningsFor(CURRENCIES.map((currency) => currency.symbol).join(" "))).toEqual([]);
  });
});

describe("backup", () => {
  const data = { ...emptyData(), invoices: [invoice({ items: [line(15, 200 / 15)] })] };

  it("round-trips", () => {
    expect(parseBackup(serializeBackup(data))).toEqual(data);
  });

  it("accepts backups made before monthly repeat existed", () => {
    const old = JSON.parse(serializeBackup(data));
    delete old.data.invoices[0].repeat;
    expect(parseBackup(JSON.stringify(old))).toEqual(data);
  });

  it("rejects files that are not backups", () => {
    expect(() => parseBackup("nope")).toThrow(/JSON/);
    expect(() => parseBackup('{"hello":1}')).toThrow(/not an Invoice Builder backup/);
  });

  it("rejects bad values inside a backup", () => {
    const broken = JSON.parse(serializeBackup(data));
    broken.data.invoices[0].issueDate = "yesterday";
    expect(() => parseBackup(JSON.stringify(broken))).toThrow(/issueDate/);
  });

  it("accepts only inline PNG or JPEG logos", () => {
    const logo = (url: string) => dataSchema.safeParse({ ...data, logos: { a: url } }).success;
    expect(logo("data:image/png;base64,AAAA")).toBe(true);
    expect(logo("https://example.com/track.png")).toBe(false);
  });
});

it("picks text that is readable on the accent color", () => {
  expect(readableTextOn("#d9dee2")).toBe("#45494d");
  expect(readableTextOn("#1e3a8a")).toBe("#ffffff");
});
