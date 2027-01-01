"use client";

import { useState } from "react";
import type { Client } from "@/lib/schema";
import { useStore } from "@/lib/store";
import { CurrencyOptions } from "./CurrencyOptions";
import { Button, NumberField, SelectField, TextAreaField, TextField } from "./ui/controls";
import { Dialog } from "./ui/Dialog";

export function ClientDialog({
  client,
  isNew,
  onClose,
  onSaved,
}: {
  client: Client;
  isNew: boolean;
  onClose: () => void;
  onSaved?: (client: Client) => void;
}) {
  const settings = useStore((s) => s.settings);
  const saveClient = useStore((s) => s.saveClient);
  const [form, setForm] = useState(client);
  const [showErrors, setShowErrors] = useState(false);
  const patch = (change: Partial<Client>) => setForm((old) => ({ ...old, ...change }));
  const nameMissing = !form.company.trim() && !form.contactName.trim();

  return (
    <Dialog title={isNew ? "New client" : "Edit client"} onClose={onClose}>
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (nameMissing) {
            setShowErrors(true);
            return;
          }
          saveClient(form);
          onSaved?.(form);
          onClose();
        }}
      >
        <TextField
          label="Company"
          value={form.company}
          onValue={(company) => patch({ company })}
          error={showErrors && nameMissing ? "Enter a company or a contact name" : undefined}
          autoFocus
        />
        <TextField
          label="Contact name"
          value={form.contactName}
          onValue={(contactName) => patch({ contactName })}
        />
        <TextField
          label="Email"
          type="email"
          value={form.email}
          onValue={(email) => patch({ email })}
        />
        <TextField
          label="Phone"
          type="tel"
          value={form.phone}
          onValue={(phone) => patch({ phone })}
        />
        <TextAreaField
          label="Address"
          className="sm:col-span-2"
          value={form.address}
          onValue={(address) => patch({ address })}
        />
        <TextField label="Tax ID" value={form.taxId} onValue={(taxId) => patch({ taxId })} />
        <SelectField
          label="Currency"
          value={form.currency ?? ""}
          onValue={(currency) => patch({ currency: currency || null })}
        >
          <option value="">Default ({settings.currency})</option>
          <CurrencyOptions />
        </SelectField>
        <NumberField
          label="Payment due after (days)"
          placeholder={`Default (${settings.termsDays})`}
          value={form.termsDays}
          decimals={0}
          max={3650}
          emptyIsNull
          onValue={(days) => patch({ termsDays: days === null ? null : Math.round(days) })}
        />
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save client</Button>
        </div>
      </form>
    </Dialog>
  );
}
