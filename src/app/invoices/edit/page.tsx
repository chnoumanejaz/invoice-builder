"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { InvoiceEditor } from "@/components/editor/InvoiceEditor";
import { EmptyState, buttonClass } from "@/components/ui/controls";
import { useStore } from "@/lib/store";

export default function EditInvoicePage() {
  return (
    <Suspense>
      <EditInvoice />
    </Suspense>
  );
}

function EditInvoice() {
  const id = useSearchParams().get("id");
  const invoice = useStore((s) => s.invoices.find((entry) => entry.id === id));
  if (!invoice) {
    return (
      <EmptyState
        title="Invoice not found"
        action={
          <Link href="/invoices" className={buttonClass()}>
            All invoices
          </Link>
        }
      >
        It may have been deleted, or it was made in another browser.
      </EmptyState>
    );
  }
  // The key resets editing state when moving between invoices.
  return <InvoiceEditor key={invoice.id} invoice={invoice} />;
}
