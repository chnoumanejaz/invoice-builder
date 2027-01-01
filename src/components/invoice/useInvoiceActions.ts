"use client";

import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import type { Invoice, InvoiceStatus } from "@/lib/schema";
import { useStore } from "@/lib/store";

export const editHref = (id: string) => `/invoices/edit?id=${id}`;

export function useInvoiceActions() {
  const router = useRouter();
  const store = useStore.getState;

  return {
    create: () => router.push(editHref(store().createInvoice())),

    duplicate: (invoice: Invoice) => {
      const id = store().duplicateInvoice(invoice.id);
      if (!id) return;
      const copy = store().invoices.find((entry) => entry.id === id);
      router.push(editHref(id));
      toast(`Invoice ${copy?.number} created from ${invoice.number}.`);
    },

    createNext: (previous: Invoice) => {
      const id = store().createNextInSeries(previous.id);
      if (!id) return;
      const next = store().invoices.find((entry) => entry.id === id);
      router.push(editHref(id));
      toast(`Invoice ${next?.number} created. Check any dates written in the descriptions.`);
    },

    setStatus: (invoice: Invoice, status: InvoiceStatus) => {
      store().setInvoiceStatus(invoice.id, status);
      toast(`Invoice ${invoice.number} marked as ${status}.`, {
        action: { label: "Undo", onClick: () => store().putInvoice(invoice) },
      });
    },

    remove: (invoice: Invoice) => {
      store().deleteInvoice(invoice.id);
      const stopped = invoice.repeat ? " It will no longer repeat." : "";
      toast(`Invoice ${invoice.number} deleted.${stopped}`, {
        action: { label: "Undo", onClick: () => store().putInvoice(invoice) },
      });
    },
  };
}
