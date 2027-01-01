"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { ClientDialog } from "@/components/ClientDialog";
import { Avatar, Button, EmptyState, IconButton, PageHeader } from "@/components/ui/controls";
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
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Clients" actions={clients.length > 0 && addButton} />
      {clients.length === 0 ? (
        <EmptyState title="No clients yet" icon={<Users />} action={addButton}>
          Save a client once and pick them from a list on every invoice.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {sorted.map((client) => {
            const name = clientLabel(client);
            const details = [client.company && client.contactName, client.email].filter(Boolean);
            return (
              <li
                key={client.id}
                className="flex items-center gap-3 rounded-2xl border border-line bg-surface py-3.5 pl-4 pr-2 shadow-card"
              >
                <Avatar name={name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{name}</p>
                  {details.map((detail) => (
                    <p key={detail} className="truncate text-sm text-muted">
                      {detail}
                    </p>
                  ))}
                </div>
                <div className="flex">
                  <IconButton
                    label={`Edit ${name}`}
                    onClick={() => setEditing({ client, isNew: false })}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton
                    label={`Delete ${name}`}
                    onClick={() => {
                      deleteClient(client.id);
                      toast(`${name} deleted. Existing invoices keep their details.`, {
                        action: { label: "Undo", onClick: () => saveClient(client) },
                      });
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <ClientDialog {...editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
