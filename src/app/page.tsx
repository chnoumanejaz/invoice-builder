"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Check, Plus } from "lucide-react";
import { InvoiceTable } from "@/components/invoice/InvoiceTable";
import { editHref, useInvoiceActions } from "@/components/invoice/useInvoiceActions";
import { Button, Card, PageHeader, cx } from "@/components/ui/controls";
import { summarizeByCurrency, type CurrencySummary } from "@/lib/dashboard";
import { todayIso } from "@/lib/dates";
import { clientLabel } from "@/lib/invoice-view";
import { formatMoney } from "@/lib/money";
import { upcomingInvoices } from "@/lib/repeat";
import { useStore } from "@/lib/store";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const invoices = useStore((s) => s.invoices);
  const name = useStore((s) => s.settings.business.contactName || s.settings.business.name);
  const today = todayIso();
  const recent = [...invoices].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
  const firstName = name.trim().split(/\s+/)[0];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={firstName ? `${greeting()}, ${firstName}` : greeting()} />
      <div className="grid gap-5 lg:gap-6">
        <SetupCard />
        <Overview summaries={summarizeByCurrency(invoices, today)} year={today.slice(0, 4)} />
        <RepeatingInvoices today={today} />
        {recent.length > 0 && (
          <section className="mt-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Recent invoices</h2>
              <Link
                href="/invoices"
                className="flex min-h-10 items-center gap-1.5 text-sm font-medium text-link hover:underline"
              >
                All invoices
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <InvoiceTable invoices={recent} />
          </section>
        )}
      </div>
    </div>
  );
}

function Overview({ summaries, year }: { summaries: CurrencySummary[]; year: string }) {
  const { create } = useInvoiceActions();
  const defaultCurrency = useStore((s) => s.settings.currency);
  const [chosen, setChosen] = useState(defaultCurrency);
  const summary = summaries.find((row) => row.currency === chosen) ??
    summaries[0] ?? {
      currency: defaultCurrency,
      outstanding: 0,
      outstandingCount: 0,
      overdue: 0,
      overdueCount: 0,
      paid: 0,
      paidCount: 0,
    };
  const money = (value: number) => formatMoney(value, summary.currency);

  return (
    <section aria-label="Overview" className="grid gap-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-5">
      <div className="flex min-h-60 flex-col justify-between gap-6 rounded-3xl bg-hero p-6 text-on-hero sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-hero-muted">Waiting to be paid</p>
          {summaries.length > 1 && (
            <div
              role="group"
              aria-label="Currency"
              className="flex gap-1 rounded-full bg-black/20 p-1"
            >
              {summaries.map(({ currency }) => (
                <button
                  key={currency}
                  type="button"
                  aria-pressed={currency === summary.currency}
                  onClick={() => setChosen(currency)}
                  className={cx(
                    "h-8 rounded-full px-3 text-xs font-medium",
                    currency === summary.currency ? "bg-lime text-on-lime" : "text-on-hero",
                  )}
                >
                  {currency}
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <p
            className={cx(
              "break-words font-semibold tabular-nums tracking-tight sm:text-5xl",
              money(summary.outstanding).length > 12 ? "text-3xl" : "text-4xl",
            )}
          >
            {money(summary.outstanding)}
          </p>
          <p className="mt-2 text-hero-muted">
            {summary.outstandingCount === 1
              ? "1 sent invoice"
              : `${summary.outstandingCount} sent invoices`}
          </p>
        </div>
        <Button variant="lime" onClick={create} className="self-start">
          <Plus className="size-4" aria-hidden />
          New invoice
        </Button>
      </div>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-1 lg:gap-5">
        <Figure
          label="Overdue"
          value={money(summary.overdue)}
          note={summary.overdueCount ? `${summary.overdueCount} past due` : "Nothing past due"}
          isAlert={summary.overdueCount > 0}
        />
        <Figure
          label={`Paid in ${year}`}
          value={money(summary.paid)}
          note={`${summary.paidCount} paid`}
        />
      </dl>
    </section>
  );
}

function Figure({
  label,
  value,
  note,
  isAlert,
}: {
  label: string;
  value: string;
  note: string;
  isAlert?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-center rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={cx(
          "mt-1.5 break-words font-semibold tabular-nums tracking-tight sm:text-2xl",
          // Two tiles share a phone's width, so long amounts need smaller type.
          value.length > 11 ? "text-base" : "text-xl",
          isAlert && "text-danger",
        )}
      >
        {value}
      </dd>
      <dd className="mt-1 text-sm text-muted">{note}</dd>
    </div>
  );
}

function RepeatingInvoices({ today }: { today: string }) {
  const invoices = useStore((s) => s.invoices);
  const { createNext } = useInvoiceActions();
  const upcoming = upcomingInvoices(invoices, today);
  if (upcoming.length === 0) return null;

  return (
    <Card title="Monthly invoices">
      <ul className="-my-3 divide-y divide-line">
        {upcoming.map(({ invoice, date, isDue }) => {
          const name = clientLabel(invoice.client) || `Invoice ${invoice.number}`;
          return (
            <li key={invoice.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <span
                className={cx(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  isDue ? "bg-lime text-on-lime" : "bg-sunken text-muted",
                )}
              >
                <CalendarClock className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 basis-40 text-sm">
                <Link
                  href={editHref(invoice.id)}
                  className="block truncate font-medium hover:underline"
                >
                  {name}
                </Link>
                <p className="text-muted">
                  {isDue ? `Ready to create, dated ${date}` : `Next on ${date}`}
                </p>
              </div>
              {isDue && (
                <Button size="sm" onClick={() => createNext(invoice)}>
                  Create invoice
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function SetupCard() {
  const hasDetails = useStore((s) => s.settings.business.name.trim() !== "");
  const hasClient = useStore((s) => s.clients.length > 0);
  const hasInvoice = useStore((s) => s.invoices.length > 0);
  if (hasDetails && hasClient && hasInvoice) return null;

  const steps = [
    {
      done: hasDetails,
      href: "/settings",
      label: "Add your details",
      note: "Name, email, logo and defaults",
    },
    {
      done: hasClient,
      href: "/clients",
      label: "Add a client",
      note: "Saved once, then picked from a list",
    },
    {
      done: hasInvoice,
      href: null,
      label: "Create an invoice",
      note: "Fill it in and download the PDF",
    },
  ];
  return (
    <Card title="Set up once, then invoice in a minute">
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.label} className="flex gap-3">
            <span
              className={cx(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium",
                step.done ? "bg-lime text-on-lime" : "bg-sunken",
              )}
            >
              {step.done ? <Check className="size-4" aria-label="Done" /> : index + 1}
            </span>
            <div className="text-sm">
              {step.href && !step.done ? (
                <Link
                  href={step.href}
                  className="font-medium text-link underline underline-offset-4"
                >
                  {step.label}
                </Link>
              ) : (
                <p className="font-medium">{step.label}</p>
              )}
              <p className="mt-0.5 text-muted">{step.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
