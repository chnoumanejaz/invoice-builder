"use client";

import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { InvoiceTable } from "@/components/invoice/InvoiceTable";
import { useInvoiceActions } from "@/components/invoice/useInvoiceActions";
import { Button, Card, PageHeader, cx } from "@/components/ui/controls";
import { summarizeByCurrency } from "@/lib/dashboard";
import { todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { useStore } from "@/lib/store";

export default function DashboardPage() {
  const invoices = useStore((s) => s.invoices);
  const { create } = useInvoiceActions();
  const today = todayIso();
  const totals = summarizeByCurrency(invoices, today);
  const recent = [...invoices].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Dashboard"
        actions={
          <Button onClick={create}>
            <Plus className="size-4" aria-hidden />
            New invoice
          </Button>
        }
      />
      <div className="grid gap-6">
        <SetupCard />
        {totals.map((row) => (
          <dl
            key={row.currency}
            className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3"
          >
            <Figure
              label={`Outstanding (${row.currency})`}
              value={formatMoney(row.outstanding, row.currency)}
              note={`${row.outstandingCount} awaiting payment`}
            />
            <Figure
              label="Overdue"
              value={formatMoney(row.overdue, row.currency)}
              note={`${row.overdueCount} past the due date`}
              alert={row.overdueCount > 0}
            />
            <Figure
              label={`Paid in ${today.slice(0, 4)}`}
              value={formatMoney(row.paid, row.currency)}
              note={`${row.paidCount} paid`}
            />
          </dl>
        ))}
        {recent.length > 0 && (
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-extrabold">Recent invoices</h2>
              <Link href="/invoices" className="text-sm text-primary underline underline-offset-4">
                All invoices
              </Link>
            </div>
            <InvoiceTable invoices={recent} />
          </section>
        )}
      </div>
    </div>
  );
}

function Figure({
  label,
  value,
  note,
  alert,
}: {
  label: string;
  value: string;
  note: string;
  alert?: boolean;
}) {
  return (
    <div className="bg-surface px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cx("mt-1 text-2xl tabular-nums", alert && "text-danger")}>{value}</dd>
      <dd className="mt-1 text-sm text-muted">{note}</dd>
    </div>
  );
}

function SetupCard() {
  const hasDetails = useStore((s) => s.settings.business.name.trim() !== "");
  const hasClient = useStore((s) => s.clients.length > 0);
  const hasInvoice = useStore((s) => s.invoices.length > 0);
  if (hasDetails && hasClient && hasInvoice) return null;

  const steps = [
    { done: hasDetails, href: "/settings", label: "Add your details", note: "Name, email, logo and defaults" },
    { done: hasClient, href: "/clients", label: "Add a client", note: "Saved once, then picked from a list" },
    { done: hasInvoice, href: null, label: "Create an invoice", note: "Fill it in and download the PDF" },
  ];
  return (
    <Card title="Set up once, then invoice in a minute">
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.label} className="flex gap-3">
            <span
              className={cx(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-sm",
                step.done ? "bg-success-soft text-success" : "bg-band",
              )}
            >
              {step.done ? <Check className="size-4" aria-label="Done" /> : index + 1}
            </span>
            <div className="text-sm">
              {step.href && !step.done ? (
                <Link href={step.href} className="text-primary underline underline-offset-4">
                  {step.label}
                </Link>
              ) : (
                <p>{step.label}</p>
              )}
              <p className="text-muted">{step.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
