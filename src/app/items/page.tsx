"use client";

import { useState } from "react";
import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { SavedItemDialog } from "@/components/SavedItemDialog";
import { Button, EmptyState, IconButton, PageHeader } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { emptySavedItem } from "@/lib/defaults";
import { formatExactPrice, formatNumber } from "@/lib/money";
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
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Saved items" actions={items.length > 0 && addButton} />
      {items.length === 0 ? (
        <EmptyState title="No saved items yet" icon={<Package />} action={addButton}>
          Save services or products you bill often, then add them to an invoice in one click.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface shadow-card">
          {sorted.map((item) => (
            <li key={item.id} className="flex items-center gap-2 py-3.5 pl-4 pr-2 sm:gap-3 sm:pl-5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{item.name}</p>
                {item.description && (
                  <p className="truncate text-sm text-muted">{item.description}</p>
                )}
              </div>
              <div className="whitespace-nowrap text-right text-sm tabular-nums">
                <p className="font-medium">{formatExactPrice(item.unitPrice, currency)}</p>
                {item.taxRate !== null && (
                  <p className="text-muted">{formatNumber(item.taxRate)}% tax</p>
                )}
              </div>
              <div className="flex max-sm:-ml-1">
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
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <SavedItemDialog {...editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
