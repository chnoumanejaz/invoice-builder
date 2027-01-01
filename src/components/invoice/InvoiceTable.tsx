"use client";

import Link from "next/link";
import { Check, Copy, Download, MoreHorizontal, Printer, Send, Trash2, Undo2 } from "lucide-react";
import { Menu, type MenuItem } from "@/components/ui/Menu";
import { calculateInvoice } from "@/lib/calc";
import { clientLabel, displayStatus } from "@/lib/invoice-view";
import { formatMoney } from "@/lib/money";
import type { Invoice } from "@/lib/schema";
import { downloadInvoice, printInvoice } from "./export";
import { StatusBadge } from "./StatusBadge";
import { editHref, useInvoiceActions } from "./useInvoiceActions";

/** A table on wide screens that folds into stacked rows on phones. */
export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <table className="w-full text-sm max-md:block">
        <thead className="border-b border-line text-left text-muted max-md:sr-only">
          <tr>
            <th className="px-4 py-3 font-normal">Number</th>
            <th className="px-4 py-3 font-normal">Client</th>
            <th className="px-4 py-3 font-normal">Issued</th>
            <th className="px-4 py-3 font-normal">Due</th>
            <th className="px-4 py-3 font-normal">Status</th>
            <th className="px-4 py-3 text-right font-normal">Total</th>
            <th className="w-12 px-2 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line max-md:block">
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
  return (
    <tr className="relative hover:bg-canvas max-md:grid max-md:grid-cols-[1fr_auto_auto] max-md:items-center max-md:gap-x-3 max-md:py-2 max-md:pl-4 max-md:pr-2">
      <td className="md:px-4 md:py-3">
        {/* The link stretches over the row so the whole row is clickable. */}
        <Link href={editHref(invoice.id)} className="font-extrabold after:absolute after:inset-0">
          {invoice.number || "No number"}
        </Link>
      </td>
      <td className="max-w-64 truncate max-md:col-start-1 max-md:row-start-2 md:px-4 md:py-3">
        {client || <span className="text-muted">No client</span>}
      </td>
      <td className="whitespace-nowrap tabular-nums max-md:hidden md:px-4 md:py-3">
        {invoice.issueDate}
      </td>
      <td className="whitespace-nowrap tabular-nums max-md:hidden md:px-4 md:py-3">
        {invoice.dueDate}
      </td>
      <td className="max-md:col-start-2 max-md:row-start-2 max-md:text-right md:px-4 md:py-3">
        <StatusBadge status={displayStatus(invoice)} />
      </td>
      <td className="whitespace-nowrap text-right tabular-nums max-md:col-start-2 max-md:row-start-1 md:px-4 md:py-3">
        {formatMoney(calculateInvoice(invoice).total, invoice.currency)}
      </td>
      <td className="max-md:col-start-3 max-md:row-span-2 max-md:row-start-1 md:px-2 md:py-1.5">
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
