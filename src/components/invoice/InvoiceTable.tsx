"use client";

import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  MoreHorizontal,
  Printer,
  Repeat,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import { Menu, type MenuItem } from "@/components/ui/Menu";
import { Avatar } from "@/components/ui/controls";
import { calculateInvoice } from "@/lib/calc";
import { clientLabel, displayStatus } from "@/lib/invoice-view";
import { formatMoney } from "@/lib/money";
import type { Invoice } from "@/lib/schema";
import { downloadInvoice, printInvoice } from "./export";
import { StatusBadge } from "./StatusBadge";
import { editHref, useInvoiceActions } from "./useInvoiceActions";

/** A table where there is room for one, otherwise stacked rows. */
export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  return (
    <div className="@container overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <table className="w-full text-sm @max-4xl:block">
        <thead className="border-b border-line text-left text-muted @max-4xl:sr-only">
          <tr>
            <th className="py-3 pl-5 pr-3 font-normal">Client</th>
            <th className="px-3 py-3 font-normal">Number</th>
            <th className="px-3 py-3 font-normal">Issued</th>
            <th className="px-3 py-3 font-normal">Due</th>
            <th className="px-3 py-3 font-normal">Status</th>
            <th className="px-3 py-3 text-right font-normal">Total</th>
            <th className="w-14 px-2 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line @max-4xl:block">
          {invoices.map((invoice) => (
            <InvoiceRow key={invoice.id} invoice={invoice} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoiceRow({ invoice }: { invoice: Invoice }) {
  const client = clientLabel(invoice.client);
  const number = invoice.number || "No number";
  const repeatIcon = invoice.repeat && (
    <Repeat className="size-3.5 shrink-0" aria-label="Repeats monthly" />
  );
  return (
    <tr className="relative transition-colors hover:bg-sunken/50 @max-4xl:grid @max-4xl:grid-cols-[minmax(0,1fr)_auto_auto] @max-4xl:items-center @max-4xl:gap-x-2 @max-4xl:py-3 @max-4xl:pl-4 @max-4xl:pr-1.5">
      <td className="max-w-72 @max-4xl:row-span-2 @4xl:py-3 @4xl:pl-5 @4xl:pr-3">
        <div className="flex items-center gap-3">
          <Avatar name={client} />
          <div className="min-w-0">
            {/* The link stretches over the row so the whole row is clickable. */}
            <Link
              href={editHref(invoice.id)}
              aria-label={`Invoice ${number}, ${client || "no client"}`}
              className="block truncate font-medium after:absolute after:inset-0"
            >
              {client || "No client yet"}
            </Link>
            <p className="flex items-center gap-1.5 truncate text-muted @4xl:hidden">
              <span className="truncate">
                {number} · {invoice.issueDate}
              </span>
              {repeatIcon}
            </p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap tabular-nums @max-4xl:hidden @4xl:px-3">
        <span className="inline-flex items-center gap-1.5">
          {number}
          {repeatIcon}
        </span>
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted @max-4xl:hidden @4xl:px-3">
        {invoice.issueDate}
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted @max-4xl:hidden @4xl:px-3">
        {invoice.dueDate}
      </td>
      <td className="@max-4xl:col-start-2 @max-4xl:row-start-2 @max-4xl:mt-1 @max-4xl:justify-self-end @4xl:px-3">
        <StatusBadge status={displayStatus(invoice)} />
      </td>
      <td className="whitespace-nowrap text-right font-medium tabular-nums @max-4xl:col-start-2 @max-4xl:row-start-1 @4xl:px-3">
        {formatMoney(calculateInvoice(invoice).total, invoice.currency)}
      </td>
      <td className="@max-4xl:col-start-3 @max-4xl:row-span-2 @max-4xl:row-start-1 @4xl:px-2">
        <div className="relative">
          <InvoiceMenu invoice={invoice} />
        </div>
      </td>
    </tr>
  );
}

export function InvoiceMenu({ invoice, onDeleted }: { invoice: Invoice; onDeleted?: () => void }) {
  const actions = useInvoiceActions();
  const icon = "size-4";
  const candidates: (MenuItem | false)[] = [
    {
      label: "Duplicate",
      icon: <Copy className={icon} />,
      onSelect: () => actions.duplicate(invoice),
    },
    {
      label: "Download PDF",
      icon: <Download className={icon} />,
      onSelect: () => void downloadInvoice(invoice),
    },
    {
      label: "Print",
      icon: <Printer className={icon} />,
      onSelect: () => void printInvoice(invoice),
    },
    invoice.status !== "sent" && {
      label: "Mark as sent",
      icon: <Send className={icon} />,
      onSelect: () => actions.setStatus(invoice, "sent"),
    },
    invoice.status !== "paid" && {
      label: "Mark as paid",
      icon: <Check className={icon} />,
      onSelect: () => actions.setStatus(invoice, "paid"),
    },
    invoice.status !== "draft" && {
      label: "Back to draft",
      icon: <Undo2 className={icon} />,
      onSelect: () => actions.setStatus(invoice, "draft"),
    },
    {
      label: "Delete",
      icon: <Trash2 className={icon} />,
      danger: true,
      onSelect: () => {
        actions.remove(invoice);
        onDeleted?.();
      },
    },
  ];
  const items = candidates.filter((item) => item !== false);

  return (
    <Menu
      label={`Actions for invoice ${invoice.number}`}
      icon={<MoreHorizontal className="size-5" aria-hidden />}
      items={items}
    />
  );
}
