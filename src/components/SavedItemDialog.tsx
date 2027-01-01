"use client";

import { useState } from "react";
import type { SavedItem } from "@/lib/schema";
import { useStore } from "@/lib/store";
import { Button, NumberField, TextAreaField, TextField } from "./ui/controls";
import { Dialog } from "./ui/Dialog";

export function SavedItemDialog({
  item,
  isNew,
  onClose,
}: {
  item: SavedItem;
  isNew: boolean;
  onClose: () => void;
}) {
  const settings = useStore((s) => s.settings);
  const saveSavedItem = useStore((s) => s.saveSavedItem);
  const [form, setForm] = useState(item);
  const [showErrors, setShowErrors] = useState(false);
  const patch = (change: Partial<SavedItem>) => setForm((old) => ({ ...old, ...change }));
  const nameMissing = !form.name.trim();

  return (
    <Dialog title={isNew ? "New saved item" : "Edit saved item"} onClose={onClose}>
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (nameMissing) {
            setShowErrors(true);
            return;
          }
          saveSavedItem(form);
          onClose();
        }}
      >
        <TextField
          label="Name"
          className="sm:col-span-2"
          value={form.name}
          onValue={(name) => patch({ name })}
          error={showErrors && nameMissing ? "Enter a name" : undefined}
          autoFocus
        />
        <TextAreaField
          label="Description"
          className="sm:col-span-2"
          rows={2}
          value={form.description}
          onValue={(description) => patch({ description })}
        />
        <NumberField
          label="Unit price"
          value={form.unitPrice}
          onValue={(price) => patch({ unitPrice: price ?? 0 })}
        />
        <NumberField
          label={`${settings.taxLabel || "Tax"} %`}
          placeholder={`Default (${settings.taxRate})`}
          value={form.taxRate}
          max={100}
          emptyIsNull
          onValue={(taxRate) => patch({ taxRate })}
        />
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save item</Button>
        </div>
      </form>
    </Dialog>
  );
}
