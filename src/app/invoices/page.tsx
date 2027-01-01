"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { InvoiceTable } from "@/components/invoice/InvoiceTable";
import { useInvoiceActions } from "@/components/invoice/useInvoiceActions";
import { Button, EmptyState, PageHeader, SelectField, TextField } from "@/components/ui/controls";
import { clientLabel, displayStatus } from "@/lib/invoice-view";
import { useStore } from "@/lib/store";

export default function InvoicesPage() {
  const invoices = useStore((s) => s.invoices);
  const { create } = useInvoiceActions();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [client, setClient] = useState("");

  const clientNames = [...new Set(invoices.map((i) => clientLabel(i.client)).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b),
  );
  const query = search.trim().toLowerCase();
  const shown = invoices
    .filter((invoice) => {
      if (status && displayStatus(invoice) !== status) return false;
      const name = clientLabel(invoice.client);
      if (client && name !== client) return false;
      const haystack = [
        invoice.number,
        name,
        invoice.client?.contactName ?? "",
        ...invoice.items.flatMap((item) => [item.name, item.description]),
      ];
      return !query || haystack.some((text) => text.toLowerCase().includes(query));
    })
    .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.createdAt - a.createdAt);

  const newButton = (
    <Button onClick={create}>
      <Plus className="size-4" aria-hidden />
      New invoice
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Invoices" actions={invoices.length > 0 && newButton} />
      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet" action={newButton}>
          Create your first one. Next month you can duplicate it and only change what is different.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_10rem_14rem]">
            <TextField
              label="Search invoices"
              hideLabel
              type="search"
              placeholder="Search number, client or item"
              value={search}
              onValue={setSearch}
            />
            <SelectField label="Status" hideLabel value={status} onValue={setStatus}>
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="overdue">Overdue</option>
              <option value="paid">Paid</option>
            </SelectField>
            <SelectField label="Client" hideLabel value={client} onValue={setClient}>
              <option value="">All clients</option>
              {clientNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </SelectField>
          </div>
          {shown.length > 0 ? (
            <InvoiceTable invoices={shown} />
          ) : (
            <EmptyState
              title="No matching invoices"
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setStatus("");
                    setClient("");
                  }}
                >
                  Clear filters
                </Button>
              }
            >
              Nothing matches this search and these filters.
            </EmptyState>
          )}
        </>
      )}
    </div>
  );
}
