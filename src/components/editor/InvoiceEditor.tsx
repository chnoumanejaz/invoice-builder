"use client";

import { useDeferredValue, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Lock, Printer, RefreshCw, Send } from "lucide-react";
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
  TextAreaField,
  TextField,
  cx,
} from "@/components/ui/controls";
import { addDays, daysBetween, isIsoDate } from "@/lib/dates";
import { senderFrom } from "@/lib/defaults";
import { unprintableCharacters } from "@/lib/font-coverage";
import { buildInvoiceView, displayStatus } from "@/lib/invoice-view";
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
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const view = buildInvoiceView(useDeferredValue(invoice), logos);
  const unprintable = unprintableCharacters(view);
  const patch = (change: Partial<Invoice>) => updateInvoice(invoice.id, change);
  const isLocked = invoice.status !== "draft" && !unlocked;
  const [numberMissing, lateDue] = [!invoice.number.trim(), invoice.dueDate < invoice.issueDate];

  const setIssueDate = (issueDate: string) => {
    if (!isIsoDate(issueDate)) return;
    // Keep the same payment period when the issue date moves.
    const gap = Math.max(0, daysBetween(invoice.issueDate, invoice.dueDate));
    patch({ issueDate, dueDate: addDays(issueDate, gap) });
  };

  return (
    <div className="mx-auto max-w-[90rem]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-extrabold">Invoice {invoice.number}</h1>
          <StatusBadge status={displayStatus(invoice)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {invoice.status === "draft" && (
            <Button variant="secondary" onClick={() => actions.setStatus(invoice, "sent")}>
              <Send className="size-4" aria-hidden />
              Mark as sent
            </Button>
          )}
          {invoice.status === "sent" && (
            <Button variant="secondary" onClick={() => actions.setStatus(invoice, "paid")}>
              <Check className="size-4" aria-hidden />
              Mark as paid
            </Button>
          )}
          <Button onClick={() => downloadInvoice(invoice)}>
            <Download className="size-4" aria-hidden />
            Download PDF
          </Button>
          <IconButton label="Print" className="max-sm:hidden" onClick={() => printInvoice(invoice)}>
            <Printer className="size-5" aria-hidden />
          </IconButton>
          <InvoiceMenu invoice={invoice} onDeleted={() => router.push("/invoices")} />
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 rounded-lg bg-band p-1 xl:hidden">
        {(["edit", "preview"] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={cx("rounded-md py-2 text-sm", tab === name ? "bg-surface" : "text-muted")}
          >
            {name === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      {unprintable.length > 0 && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning"
        >
          The PDF font does not include {unprintable.slice(0, 12).join(" ")}
          {unprintable.length > 12 && " and others"}, so the PDF will leave{" "}
          {unprintable.length === 1 ? "it" : "them"} out. Latin, Greek and Cyrillic text works.
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={cx("min-w-0", tab !== "edit" && "max-xl:hidden")}>
          {isLocked && (
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-band px-4 py-3 text-sm">
              <Lock className="size-4 shrink-0" aria-hidden />
              <p className="flex-1">
                This invoice is marked as {invoice.status}, so it is locked against accidental
                changes.
              </p>
              <Button size="sm" variant="secondary" onClick={() => setUnlocked(true)}>
                Edit anyway
              </Button>
            </div>
          )}
          {invoice.status === "paid" && invoice.paidDate && (
            <Card className="mb-4">
              <TextField
                label="Paid on"
                type="date"
                className="max-w-56"
                value={invoice.paidDate}
                onValue={(paidDate) => isIsoDate(paidDate) && patch({ paidDate })}
              />
            </Card>
          )}
          <fieldset disabled={isLocked} className="grid min-w-0 gap-4">
            <legend className="sr-only">Invoice details</legend>
            {invoice.status === "draft" && <SenderNotice invoice={invoice} />}
            <Card>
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
        </div>
        <div className={cx("min-w-0 xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto", tab !== "preview" && "max-xl:hidden")}>
          <InvoicePreview view={view} />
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
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-info-soft px-4 py-3 text-sm text-info">
      <p className="flex-1">Your saved details changed after this draft was made.</p>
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
