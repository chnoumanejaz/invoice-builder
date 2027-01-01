"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { ClientDialog } from "@/components/ClientDialog";
import { Button, SelectField } from "@/components/ui/controls";
import { addDays } from "@/lib/dates";
import { emptyClient } from "@/lib/defaults";
import { clientLabel } from "@/lib/invoice-view";
import type { Client, Invoice } from "@/lib/schema";
import { useStore } from "@/lib/store";

export function ClientPicker({
  invoice,
  onChange,
}: {
  invoice: Invoice;
  onChange: (patch: Partial<Invoice>) => void;
}) {
  const clients = useStore((s) => s.clients);
  const settings = useStore((s) => s.settings);
  const [dialog, setDialog] = useState<{ client: Client; isNew: boolean } | null>(null);
  const { client } = invoice;
  const isSaved = clients.some((entry) => entry.id === client?.id);
  const sorted = [...clients].sort((a, b) => clientLabel(a).localeCompare(clientLabel(b)));

  const select = (next: Client | null) =>
    onChange(
      next
        ? {
            client: next,
            currency: next.currency ?? settings.currency,
            dueDate: addDays(invoice.issueDate, next.termsDays ?? settings.termsDays),
          }
        : { client: null },
    );

  return (
    <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
      <SelectField
        label="Client"
        className="grow basis-full sm:basis-56"
        value={client?.id ?? ""}
        onValue={(id) => select(clients.find((entry) => entry.id === id) ?? null)}
      >
        <option value="">Choose a client</option>
        {client && !isSaved && (
          <option value={client.id}>{clientLabel(client)} (not in saved clients)</option>
        )}
        {sorted.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {clientLabel(entry)}
          </option>
        ))}
      </SelectField>
      {client && (
        <Button
          variant="secondary"
          className="max-sm:flex-1"
          onClick={() => setDialog({ client, isNew: false })}
        >
          <Pencil className="size-4" aria-hidden />
          Edit
        </Button>
      )}
      <Button
        variant="secondary"
        className="max-sm:flex-1"
        onClick={() => setDialog({ client: emptyClient(), isNew: true })}
      >
        <Plus className="size-4" aria-hidden />
        New client
      </Button>
      {dialog && (
        <ClientDialog
          {...dialog}
          onClose={() => setDialog(null)}
          // Editing only refreshes the details; picking also applies defaults.
          onSaved={(saved) => (dialog.isNew ? select(saved) : onChange({ client: saved }))}
        />
      )}
    </div>
  );
}
