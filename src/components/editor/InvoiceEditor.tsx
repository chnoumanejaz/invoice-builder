"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  Download,
  Eye,
  Lock,
  Pencil,
  Printer,
  RefreshCw,
  Send,
} from "lucide-react";
import { CurrencyOptions } from "@/components/CurrencyOptions";
import { InvoiceMenu } from "@/components/invoice/InvoiceTable";
import { InvoicePreview } from "@/components/invoice/InvoicePreview";
import { StatusBadge } from "@/components/invoice/StatusBadge";
import { downloadInvoice, printInvoice } from "@/components/invoice/export";
import { useInvoiceActions } from "@/components/invoice/useInvoiceActions";
import {
  Button,
  Card,
  IconButton,
  SelectField,
  Switch,
  TextAreaField,
  TextField,
  cx,
} from "@/components/ui/controls";
import { calculateInvoice } from "@/lib/calc";
import { addDays, dayOfMonth, daysBetween, isIsoDate } from "@/lib/dates";
import { senderFrom } from "@/lib/defaults";
import { unprintableCharacters } from "@/lib/font-coverage";
import { buildInvoiceView, displayStatus } from "@/lib/invoice-view";
import { formatMoney } from "@/lib/money";
import { nextRepeatDate } from "@/lib/repeat";
import type { Invoice } from "@/lib/schema";
import { useStore } from "@/lib/store";
import { ClientPicker } from "./ClientPicker";
import { LineItems } from "./LineItems";
import { TotalsEditor } from "./TotalsEditor";

export function InvoiceEditor({ invoice }: { invoice: Invoice }) {
  const router = useRouter();
  const actions = useInvoiceActions();
  const updateInvoice = useStore((s) => s.updateInvoice);
  const logos = useStore((s) => s.logos);
  const isNumberTaken = useStore((s) =>
    s.invoices.some(
      (other) => other.id !== invoice.id && other.number.trim() === invoice.number.trim(),
    ),
  );
  const [unlocked, setUnlocked] = useState(false);
  /** Below the width that fits both, one of form and preview shows. */
  const [isPreviewing, setIsPreviewing] = useState(false);
  const view = buildInvoiceView(useDeferredValue(invoice), logos);
  const unprintable = unprintableCharacters(view);
  const patch = (change: Partial<Invoice>) => updateInvoice(invoice.id, change);
  const isLocked = invoice.status !== "draft" && !unlocked;
  const [numberMissing, lateDue] = [!invoice.number.trim(), invoice.dueDate < invoice.issueDate];

  const setIssueDate = (issueDate: string) => {
    if (!isIsoDate(issueDate)) return;
    // Keep the same payment period when the issue date moves.
    const gap = Math.max(0, daysBetween(invoice.issueDate, invoice.dueDate));
    patch({
      issueDate,
      dueDate: addDays(issueDate, gap),
      repeat: invoice.repeat && { day: dayOfMonth(issueDate) },
    });
  };

  const toggleRepeat = (isOn: boolean) =>
    patch({ repeat: isOn ? { day: dayOfMonth(invoice.issueDate) } : null });
  const nextDate = nextRepeatDate(invoice);

  return (
    <div className="mx-auto max-w-[92rem]">
      <div className="mb-5 lg:mb-6">
        <Link
          href="/invoices"
          className="-ml-1 mb-1 inline-flex min-h-10 items-center gap-1 pr-2 text-sm text-muted hover:text-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Invoices
        </Link>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
              Invoice {invoice.number}
            </h1>
            <StatusBadge status={displayStatus(invoice)} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {invoice.status !== "paid" && (
              <Button
                variant="secondary"
                className="max-sm:hidden"
                onClick={() =>
                  actions.setStatus(invoice, invoice.status === "draft" ? "sent" : "paid")
                }
              >
                {invoice.status === "draft" ? (
                  <Send className="size-4" aria-hidden />
                ) : (
                  <Check className="size-4" aria-hidden />
                )}
                {invoice.status === "draft" ? "Mark as sent" : "Mark as paid"}
              </Button>
            )}
            <Button className="max-lg:hidden" onClick={() => downloadInvoice(invoice)}>
              <Download className="size-4" aria-hidden />
              Download PDF
            </Button>
            <IconButton
              label="Print"
              className="max-sm:hidden"
              onClick={() => printInvoice(invoice)}
            >
              <Printer className="size-5" aria-hidden />
            </IconButton>
            <InvoiceMenu invoice={invoice} onDeleted={() => router.push("/invoices")} />
          </div>
        </div>
      </div>

      {unprintable.length > 0 && (
        <p role="alert" className="mb-4 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">
          The PDF font does not include {unprintable.slice(0, 12).join(" ")}
          {unprintable.length > 12 && " and others"}, so the PDF will leave{" "}
          {unprintable.length === 1 ? "it" : "them"} out. Latin, Greek and Cyrillic text works.
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-8">
        <div className={cx("grid min-w-0 gap-4", isPreviewing && "max-xl:hidden")}>
          {isLocked && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-sunken px-4 py-3 text-sm">
              <Lock className="size-4 shrink-0" aria-hidden />
              <p className="flex-1 basis-48">
                This invoice is marked as {invoice.status}, so it is locked against accidental
                changes.
              </p>
              <Button size="sm" variant="secondary" onClick={() => setUnlocked(true)}>
                Edit anyway
              </Button>
            </div>
          )}
          {invoice.status === "draft" && <SenderNotice invoice={invoice} />}
          {invoice.status === "paid" && invoice.paidDate && (
            <Card>
              <TextField
                label="Paid on"
                type="date"
                className="sm:max-w-56"
                value={invoice.paidDate}
                onValue={(paidDate) => isIsoDate(paidDate) && patch({ paidDate })}
              />
            </Card>
          )}
          <fieldset disabled={isLocked} className="grid min-w-0 gap-4">
            <legend className="sr-only">Invoice details</legend>
            <Card title="Details">
              <div className="grid gap-4 sm:grid-cols-2">
                <ClientPicker invoice={invoice} onChange={patch} />
                <TextField
                  label="Invoice number"
                  maxLength={60}
                  value={invoice.number}
                  onValue={(number) => patch({ number })}
                  error={
                    numberMissing
                      ? "Enter an invoice number"
                      : isNumberTaken
                        ? "Another invoice already uses this number"
                        : undefined
                  }
                />
                <SelectField
                  label="Currency"
                  value={invoice.currency}
                  onValue={(currency) => patch({ currency })}
                >
                  <CurrencyOptions />
                </SelectField>
                <TextField
                  label="Issue date"
                  type="date"
                  value={invoice.issueDate}
                  onValue={setIssueDate}
                />
                <TextField
                  label="Due date"
                  type="date"
                  value={invoice.dueDate}
                  onValue={(dueDate) => isIsoDate(dueDate) && patch({ dueDate })}
                  error={lateDue ? "This is before the issue date" : undefined}
                />
              </div>
            </Card>
            <LineItems invoice={invoice} onChange={patch} />
            <TotalsEditor invoice={invoice} onChange={patch} />
            <Card title="Footer">
              <div className="grid gap-4">
                <TextAreaField
                  label="Payment details"
                  value={invoice.paymentDetails}
                  onValue={(paymentDetails) => patch({ paymentDetails })}
                />
                <TextAreaField
                  label="Notes"
                  rows={2}
                  value={invoice.notes}
                  onValue={(notes) => patch({ notes })}
                />
                <TextAreaField
                  label="Terms"
                  rows={2}
                  value={invoice.terms}
                  onValue={(terms) => patch({ terms })}
                />
              </div>
            </Card>
          </fieldset>
          {/* Outside the locked fields: a sent invoice can still start a series. */}
          <Card>
            <Switch
              label="Repeat monthly"
              hint={
                nextDate
                  ? `On ${nextDate} the next invoice will be ready to create on your dashboard.`
                  : "Get a ready-made copy on your dashboard each month."
              }
              checked={invoice.repeat !== null}
              onChecked={toggleRepeat}
            />
          </Card>
        </div>
        <div
          className={cx(
            "min-w-0 xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto xl:rounded-3xl xl:bg-sunken xl:p-6",
            !isPreviewing && "max-xl:hidden",
          )}
        >
          <InvoicePreview view={view} />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg lg:left-60 xl:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <p className="min-w-0 flex-1">
            <span className="block text-xs text-muted">Total</span>
            <span className="block truncate font-semibold tabular-nums">
              {formatMoney(calculateInvoice(invoice).total, invoice.currency)}
            </span>
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setIsPreviewing(!isPreviewing);
              window.scrollTo({ top: 0 });
            }}
          >
            {isPreviewing ? (
              <Pencil className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
            {isPreviewing ? "Edit" : "Preview"}
          </Button>
          <Button aria-label="Download PDF" onClick={() => downloadInvoice(invoice)}>
            <Download className="size-4" aria-hidden />
            PDF
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Offers the latest saved details when a draft was made before they changed. */
function SenderNotice({ invoice }: { invoice: Invoice }) {
  const settings = useStore((s) => s.settings);
  const savedClient = useStore((s) => s.clients.find((c) => c.id === invoice.client?.id));
  const updateInvoice = useStore((s) => s.updateInvoice);
  const sender = senderFrom(settings);
  const client = savedClient ?? invoice.client;
  const isCurrent =
    JSON.stringify([sender, client]) === JSON.stringify([invoice.sender, invoice.client]);
  if (isCurrent) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-info-soft px-4 py-3 text-sm text-info">
      <p className="flex-1 basis-48">Your saved details changed after this draft was made.</p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => updateInvoice(invoice.id, { sender, client })}
      >
        <RefreshCw className="size-4" aria-hidden />
        Update from saved details
      </Button>
    </div>
  );
}
