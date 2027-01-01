"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { SavedItemDialog } from "@/components/SavedItemDialog";
import { Button, EmptyState, IconButton, PageHeader } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { emptySavedItem } from "@/lib/defaults";
import { formatNumber, formatUnitPrice } from "@/lib/money";
import type { SavedItem } from "@/lib/schema";
import { useStore } from "@/lib/store";

export default function SavedItemsPage() {
  const items = useStore((s) => s.savedItems);
  const currency = useStore((s) => s.settings.currency);
  const saveSavedItem = useStore((s) => s.saveSavedItem);
  const deleteSavedItem = useStore((s) => s.deleteSavedItem);
  const [editing, setEditing] = useState<{ item: SavedItem; isNew: boolean } | null>(null);
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));

  const addButton = (
    <Button onClick={() => setEditing({ item: emptySavedItem(), isNew: true })}>
      <Plus className="size-4" aria-hidden />
      New item
    </Button>
  );

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Saved items" actions={items.length > 0 && addButton} />
      {items.length === 0 ? (
        <EmptyState title="No saved items yet" action={addButton}>
          Save services or products you bill often, then add them to an invoice in one click.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {sorted.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3 pl-4 pr-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{item.name}</p>
                <p className="truncate text-sm text-muted">{item.description}</p>
              </div>
              <div className="text-right text-sm tabular-nums">
                <p>{formatUnitPrice(item.unitPrice, currency)}</p>
                {item.taxRate !== null && (
                  <p className="text-muted">{formatNumber(item.taxRate)}% tax</p>
                )}
              </div>
              <IconButton
                label={`Edit ${item.name}`}
                onClick={() => setEditing({ item, isNew: false })}
              >
                <Pencil className="size-4" aria-hidden />
              </IconButton>
              <IconButton
                label={`Delete ${item.name}`}
                onClick={() => {
                  deleteSavedItem(item.id);
                  toast(`${item.name} deleted.`, {
                    action: { label: "Undo", onClick: () => saveSavedItem(item) },
                  });
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      {editing && <SavedItemDialog {...editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
