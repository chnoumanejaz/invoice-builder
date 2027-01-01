"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  IconButton,
  NumberField,
  SelectField,
  TextField,
} from "@/components/ui/controls";
import { calculateInvoice } from "@/lib/calc";
import { newId } from "@/lib/id";
import { formatMoney, getCurrency } from "@/lib/money";
import type { Extra, Invoice } from "@/lib/schema";

const SUGGESTIONS = ["Bonus", "Overtime", "Expenses", "Advance paid", "Late fee"];

export function TotalsEditor({
  invoice,
  onChange,
}: {
  invoice: Invoice;
  onChange: (patch: Partial<Invoice>) => void;
}) {
  const { discount, extras, currency } = invoice;
  const { symbol } = getCurrency(currency);
  const { total } = calculateInvoice(invoice);
  const replace = (next: Extra) =>
    onChange({ extras: extras.map((extra) => (extra.id === next.id ? next : extra)) });

  return (
    <Card title="Discount, bonus and extras">
      <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
        <NumberField
          label="Discount"
          value={discount.value}
          max={discount.type === "percent" ? 100 : undefined}
          onValue={(value) => onChange({ discount: { ...discount, value: value ?? 0 } })}
        />
        <SelectField
          label="Discount type"
          value={discount.type}
          onValue={(value) => {
            const type = value === "fixed" ? "fixed" : "percent";
            const amount = type === "percent" ? Math.min(discount.value, 100) : discount.value;
            onChange({ discount: { type, value: amount } });
          }}
        >
          <option value="percent">Percent (%)</option>
          <option value="fixed">Amount ({symbol})</option>
        </SelectField>
      </div>

      <datalist id="extra-labels">
        {SUGGESTIONS.map((label) => (
          <option key={label} value={label} />
        ))}
      </datalist>
      {extras.length > 0 && (
        <ul className="mt-4 grid gap-3">
          {extras.map((extra) => (
            <li
              key={extra.id}
              className="grid grid-cols-[1fr_1fr_auto] items-end gap-x-2 gap-y-3 max-sm:rounded-2xl max-sm:bg-sunken/60 max-sm:p-3 sm:grid-cols-[1.6fr_1fr_1fr_auto]"
            >
              <TextField
                label="Label"
                list="extra-labels"
                className="max-sm:col-span-full"
                value={extra.label}
                onValue={(label) => replace({ ...extra, label })}
              />
              <SelectField
                label="Type"
                value={extra.kind}
                onValue={(kind) =>
                  replace({ ...extra, kind: kind === "deduct" ? "deduct" : "add" })
                }
              >
                <option value="add">Add (+)</option>
                <option value="deduct">Deduct (−)</option>
              </SelectField>
              <NumberField
                label="Amount"
                value={extra.amount}
                onValue={(amount) => replace({ ...extra, amount: amount ?? 0 })}
              />
              <IconButton
                label={`Remove ${extra.label || "extra"}`}
                onClick={() => onChange({ extras: extras.filter((e) => e.id !== extra.id) })}
              >
                <Trash2 className="size-4" aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="secondary"
        className="mt-4"
        onClick={() =>
          onChange({
            extras: [
              ...extras,
              { id: newId(), kind: "add", label: extras.length ? "" : "Bonus", amount: 0 },
            ],
          })
        }
      >
        <Plus className="size-4" aria-hidden />
        Add bonus or extra
      </Button>
      <p className="mt-3 text-sm text-muted">Extras are added after tax and are not taxed.</p>

      <p className="mt-5 flex flex-wrap justify-between gap-x-4 border-t border-line pt-5 text-xl font-semibold tracking-tight">
        <span>Total</span>
        <span className="tabular-nums">{formatMoney(total, currency)}</span>
      </p>
      {total < 0 && (
        <p className="mt-1 text-sm text-danger">
          The deductions are larger than the rest of the invoice.
        </p>
      )}
    </Card>
  );
}
