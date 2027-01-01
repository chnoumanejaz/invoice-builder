"use client";

import { ArrowDown, ArrowUp, Bookmark, Plus, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  IconButton,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { calculateInvoice, withLineTotal } from "@/lib/calc";
import { newLineItem } from "@/lib/defaults";
import { newId } from "@/lib/id";
import { getCurrency } from "@/lib/money";
import type { Invoice, LineItem } from "@/lib/schema";
import { useStore } from "@/lib/store";

export function LineItems({
  invoice,
  onChange,
}: {
  invoice: Invoice;
  onChange: (patch: Partial<Invoice>) => void;
}) {
  const savedItems = useStore((s) => s.savedItems);
  const defaultTax = useStore((s) => s.settings.taxRate);
  const saveSavedItem = useStore((s) => s.saveSavedItem);
  const { items } = invoice;
  const { lineAmounts } = calculateInvoice(invoice);
  const { decimals } = getCurrency(invoice.currency);
  const taxLabel = invoice.sender.taxLabel.trim() || "Tax";

  const setItems = (next: LineItem[]) => onChange({ items: next });
  const replace = (next: LineItem) =>
    setItems(items.map((item) => (item.id === next.id ? next : item)));
  const move = (index: number, offset: number) => {
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(index + offset, 0, moved);
    setItems(next);
  };
  const addSaved = (id: string) => {
    const saved = savedItems.find((entry) => entry.id === id);
    if (!saved) return;
    // Fill the untouched first line rather than leaving it empty above.
    const kept = items.filter((item) => item.name || item.description || item.unitPrice > 0);
    setItems([...kept, newLineItem(defaultTax, saved)]);
  };
  const saveForLater = (item: LineItem) => {
    const { name, description, unitPrice, taxRate } = item;
    const existing = savedItems.find((entry) => entry.name.trim() === name.trim());
    saveSavedItem({ id: existing?.id ?? newId(), name, description, unitPrice, taxRate });
    toast(existing ? `Saved item “${name}” updated.` : `“${name}” added to saved items.`);
  };

  return (
    <Card title="Items">
      <ol className="grid gap-4">
        {items.map((item, index) => {
          const title = item.name.trim() || `item ${index + 1}`;
          return (
            <li key={item.id} className="rounded-2xl bg-sunken/60 p-3 sm:p-4">
              <div className="-mt-1 mb-1.5 flex items-center justify-between">
                <p className="text-sm text-muted">Item {index + 1}</p>
                <div className="-mr-2 flex">
                  {items.length > 1 && (
                    <>
                      <IconButton
                        label={`Move ${title} up`}
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton
                        label={`Move ${title} down`}
                        disabled={index === items.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown className="size-4" aria-hidden />
                      </IconButton>
                    </>
                  )}
                  <IconButton
                    label={`Save ${title} for later invoices`}
                    disabled={!item.name.trim()}
                    onClick={() => saveForLater(item)}
                  >
                    <Bookmark className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton
                    label={`Remove ${title}`}
                    onClick={() => setItems(items.filter((entry) => entry.id !== item.id))}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1.3fr_1fr_1.3fr]">
                <TextField
                  label="Product or service"
                  className="col-span-full"
                  value={item.name}
                  onValue={(name) => replace({ ...item, name })}
                />
                <TextAreaField
                  label="Description"
                  rows={2}
                  className="col-span-full"
                  value={item.description}
                  onValue={(description) => replace({ ...item, description })}
                />
                <NumberField
                  label="Quantity"
                  value={item.quantity}
                  onValue={(quantity) => replace({ ...item, quantity: quantity ?? 0 })}
                />
                <NumberField
                  label="Unit price"
                  value={item.unitPrice}
                  fixed={decimals}
                  onValue={(unitPrice) => replace({ ...item, unitPrice: unitPrice ?? 0 })}
                />
                <NumberField
                  label={`${taxLabel} %`}
                  value={item.taxRate}
                  max={100}
                  onValue={(taxRate) => replace({ ...item, taxRate: taxRate ?? 0 })}
                />
                <NumberField
                  label="Total"
                  title="Type a total to work out the unit price"
                  value={lineAmounts[index]}
                  decimals={decimals}
                  fixed={decimals}
                  onValue={(total) => replace(withLineTotal(item, total ?? 0))}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 grid gap-3 sm:flex">
        <Button variant="secondary" onClick={() => setItems([...items, newLineItem(defaultTax)])}>
          <Plus className="size-4" aria-hidden />
          Add item
        </Button>
        {savedItems.length > 0 && (
          <SelectField label="Add a saved item" hideLabel value="" onValue={addSaved}>
            <option value="">Add a saved item…</option>
            {savedItems.map((saved) => (
              <option key={saved.id} value={saved.id}>
                {saved.name}
              </option>
            ))}
          </SelectField>
        )}
      </div>
      <p className="mt-3 text-sm text-muted">
        Type a total and the unit price is worked out for you. Prices keep every decimal you enter,
        and print on the invoice {decimals === 0 ? "without them" : `with ${decimals}`}.
      </p>
    </Card>
  );
}
