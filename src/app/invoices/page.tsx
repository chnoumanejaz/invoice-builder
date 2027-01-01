"use client";

import { useState } from "react";
import { FileText, Plus, Search } from "lucide-react";
import { InvoiceTable } from "@/components/invoice/InvoiceTable";
import { useInvoiceActions } from "@/components/invoice/useInvoiceActions";
import {
  Button,
  EmptyState,
  PageHeader,
  Segmented,
  SelectField,
  TextField,
} from "@/components/ui/controls";
import { clientLabel, displayStatus, type DisplayStatus } from "@/lib/invoice-view";
import { useStore } from "@/lib/store";

const STATUSES: { value: DisplayStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
];

export default function InvoicesPage() {
  const invoices = useStore((s) => s.invoices);
  const { create } = useInvoiceActions();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DisplayStatus | "all">("all");
  const [client, setClient] = useState("");

  const clientNames = [...new Set(invoices.map((i) => clientLabel(i.client)).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b),
  );
  const query = search.trim().toLowerCase();
  // Everything but the status, so each status can show its own count.
  const matching = invoices.filter((invoice) => {
    const name = clientLabel(invoice.client);
    if (client && name !== client) return false;
    const haystack = [
      invoice.number,
      name,
      invoice.client?.contactName ?? "",
      ...invoice.items.flatMap((item) => [item.name, item.description]),
    ];
    return !query || haystack.some((text) => text.toLowerCase().includes(query));
  });
  const withStatus = (wanted: DisplayStatus | "all") =>
    wanted === "all" ? matching : matching.filter((i) => displayStatus(i) === wanted);
  const shown = withStatus(status).toSorted(
    (a, b) => b.issueDate.localeCompare(a.issueDate) || b.createdAt - a.createdAt,
  );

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
        <EmptyState title="No invoices yet" icon={<FileText />} action={newButton}>
          Create your first one. Next month you can duplicate it and only change what is different.
        </EmptyState>
      ) : (
        <>
          <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_15rem]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <TextField
                label="Search invoices"
                hideLabel
                type="search"
                placeholder="Search number, client or item"
                className="[&_input]:pl-10"
                value={search}
                onValue={setSearch}
              />
            </div>
            <SelectField label="Client" hideLabel value={client} onValue={setClient}>
              <option value="">All clients</option>
              {clientNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </SelectField>
          </div>
          <div className="mb-4">
            <Segmented
              label="Status"
              value={status}
              onValue={setStatus}
              options={STATUSES.map((option) => ({
                ...option,
                count: withStatus(option.value).length,
              }))}
            />
          </div>
          {shown.length > 0 ? (
            <InvoiceTable invoices={shown} />
          ) : (
            <EmptyState
              title="No matching invoices"
              icon={<Search />}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setStatus("all");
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
