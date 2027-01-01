"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ClientDialog } from "@/components/ClientDialog";
import { Button, EmptyState, IconButton, PageHeader } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { emptyClient } from "@/lib/defaults";
import { clientLabel } from "@/lib/invoice-view";
import type { Client } from "@/lib/schema";
import { useStore } from "@/lib/store";

export default function ClientsPage() {
  const clients = useStore((s) => s.clients);
  const saveClient = useStore((s) => s.saveClient);
  const deleteClient = useStore((s) => s.deleteClient);
  const [editing, setEditing] = useState<{ client: Client; isNew: boolean } | null>(null);
  const sorted = [...clients].sort((a, b) => clientLabel(a).localeCompare(clientLabel(b)));

  const addButton = (
    <Button onClick={() => setEditing({ client: emptyClient(), isNew: true })}>
      <Plus className="size-4" aria-hidden />
      New client
    </Button>
  );

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Clients" actions={clients.length > 0 && addButton} />
      {clients.length === 0 ? (
        <EmptyState title="No clients yet" action={addButton}>
          Save a client once and pick them from a list on every invoice.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {sorted.map((client) => (
            <li key={client.id} className="flex items-center gap-3 py-3 pl-4 pr-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{clientLabel(client)}</p>
                <p className="truncate text-sm text-muted">
                  {[client.company && client.contactName, client.email, client.currency]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <IconButton
                label={`Edit ${clientLabel(client)}`}
                onClick={() => setEditing({ client, isNew: false })}
              >
                <Pencil className="size-4" aria-hidden />
              </IconButton>
              <IconButton
                label={`Delete ${clientLabel(client)}`}
                onClick={() => {
                  deleteClient(client.id);
                  toast(`${clientLabel(client)} deleted. Existing invoices keep their details.`, {
                    action: { label: "Undo", onClick: () => saveClient(client) },
                  });
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      {editing && <ClientDialog {...editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
