"use client";

import { useRef, useState } from "react";
import { Download, ImagePlus, KeyRound, Trash2, Upload } from "lucide-react";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { CurrencyOptions } from "@/components/CurrencyOptions";
import {
  Button,
  Field,
  NumberField,
  PageHeader,
  SelectField,
  TextAreaField,
  TextField,
  cx,
} from "@/components/ui/controls";
import { Dialog } from "@/components/ui/Dialog";
import { toast } from "@/components/ui/toast";
import { parseBackup, serializeBackup } from "@/lib/backup";
import { todayIso } from "@/lib/dates";
import { DEFAULT_ACCENT, emptyData } from "@/lib/defaults";
import { downloadBlob } from "@/lib/download";
import { readLogo } from "@/lib/logo";
import { nextInvoiceNumber } from "@/lib/numbering";
import type { AppData, Business } from "@/lib/schema";
import { pickData, useStore } from "@/lib/store";

const ACCENTS = [
  [DEFAULT_ACCENT, "Grey"],
  ["#cfe3dc", "Sage"],
  ["#f0dfc8", "Sand"],
  ["#24404f", "Slate"],
  ["#1e3a8a", "Navy"],
  ["#166046", "Green"],
  ["#8c2f39", "Burgundy"],
];

export default function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const invoices = useStore((s) => s.invoices);
  const update = useStore((s) => s.updateSettings);
  const { business } = settings;
  const patchBusiness = (patch: Partial<Business>) =>
    update({ business: { ...business, ...patch } });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Settings"
        description="Changes save as you type and apply to new invoices. Older invoices keep their own details."
      />
      <div className="grid gap-5 lg:gap-6">
        <Section title="Your details" description="Who the invoice is from.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Your name or business name"
              value={business.name}
              onValue={(name) => patchBusiness({ name })}
            />
            <TextField
              label="Contact name (optional)"
              value={business.contactName}
              onValue={(contactName) => patchBusiness({ contactName })}
            />
            <TextField
              label="Email"
              type="email"
              value={business.email}
              onValue={(email) => patchBusiness({ email })}
            />
            <TextField
              label="Phone"
              type="tel"
              value={business.phone}
              onValue={(phone) => patchBusiness({ phone })}
            />
            <TextAreaField
              label="Address"
              value={business.address}
              onValue={(address) => patchBusiness({ address })}
            />
            <TextField
              label="Tax ID"
              value={business.taxId}
              onValue={(taxId) => patchBusiness({ taxId })}
            />
          </div>
        </Section>

        <Section title="Appearance" description="How your invoices look.">
          <div className="grid gap-5 sm:grid-cols-2">
            <LogoField />
            <SelectField
              label="Paper size"
              value={settings.paper}
              onValue={(paper) => update({ paper: paper === "A4" ? "A4" : "LETTER" })}
            >
              <option value="LETTER">US Letter</option>
              <option value="A4">A4</option>
            </SelectField>
            <AccentField />
          </div>
        </Section>

        <Section title="Invoice numbers" description="Each new invoice takes the next number.">
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label="Prefix (optional)"
              placeholder="INV-"
              maxLength={40}
              value={settings.numberPrefix}
              onValue={(numberPrefix) => update({ numberPrefix })}
            />
            <NumberField
              label="Start from"
              value={settings.nextNumber}
              decimals={0}
              max={999_999_999}
              onValue={(value) => update({ nextNumber: Math.max(1, Math.round(value ?? 1)) })}
            />
            <SelectField
              label="Digits"
              value={settings.numberPadding}
              onValue={(digits) => update({ numberPadding: Number(digits) })}
            >
              {[1, 2, 3, 4, 5, 6].map((digits) => (
                <option key={digits}>{digits}</option>
              ))}
            </SelectField>
          </div>
          <p className="mt-4 text-sm text-muted">
            Your next invoice will be{" "}
            <span className="font-medium text-ink">{nextInvoiceNumber(settings, invoices)}</span>.
          </p>
        </Section>

        <Section
          title="Defaults for new invoices"
          description="Filled in for you, and editable on each invoice."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Currency"
              value={settings.currency}
              onValue={(currency) => update({ currency })}
            >
              <CurrencyOptions />
            </SelectField>
            <NumberField
              label="Payment due after (days)"
              value={settings.termsDays}
              decimals={0}
              max={3650}
              onValue={(days) => update({ termsDays: Math.round(days ?? 0) })}
            />
            <TextField
              label="Tax name"
              hint="Shown on the invoice, for example Tax, GST or VAT"
              maxLength={20}
              value={settings.taxLabel}
              onValue={(taxLabel) => update({ taxLabel })}
            />
            <NumberField
              label="Tax rate %"
              value={settings.taxRate}
              max={100}
              onValue={(taxRate) => update({ taxRate: taxRate ?? 0 })}
            />
            <TextAreaField
              label="Payment details"
              placeholder="Bank name, account name, account number…"
              className="sm:col-span-2"
              value={settings.paymentDetails}
              onValue={(paymentDetails) => update({ paymentDetails })}
            />
            <TextAreaField
              label="Notes"
              value={settings.notes}
              onValue={(notes) => update({ notes })}
            />
            <TextAreaField
              label="Terms"
              value={settings.terms}
              onValue={(terms) => update({ terms })}
            />
          </div>
        </Section>

        <PasswordSection />
        <DataSection />
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-6 lg:grid-cols-[14rem_1fr] lg:gap-10">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-pretty text-sm text-muted">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function PasswordSection() {
  const [isChanging, setIsChanging] = useState(false);
  return (
    <Section title="Password" description="Asked for each time you open the app in a new tab.">
      <Button variant="secondary" onClick={() => setIsChanging(true)}>
        <KeyRound className="size-4" aria-hidden />
        Change password
      </Button>
      {isChanging && <ChangePasswordDialog onClose={() => setIsChanging(false)} />}
    </Section>
  );
}

function LogoField() {
  const logo = useStore((s) => (s.settings.logoId ? s.logos[s.settings.logoId] : null));
  const setLogo = useStore((s) => s.setLogo);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">Logo (replaces your name at the top)</p>
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element -- inline data URL
        <img
          src={logo}
          alt="Your logo"
          className="mb-3 max-h-20 max-w-full rounded-xl border border-line bg-white p-2"
        />
      )}
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => input.current?.click()}>
          <ImagePlus className="size-4" aria-hidden />
          {logo ? "Replace logo" : "Upload logo"}
        </Button>
        {logo && (
          <Button variant="ghost" onClick={() => setLogo(null)}>
            Remove
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Logo file"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          try {
            setLogo(await readLogo(file));
          } catch (error) {
            toast(error instanceof Error ? error.message : "That image could not be used.", {
              tone: "error",
            });
          }
        }}
      />
    </div>
  );
}

function AccentField() {
  const accent = useStore((s) => s.settings.accent);
  const update = useStore((s) => s.updateSettings);
  return (
    <div className="sm:col-span-2">
      <p className="mb-2 text-sm font-medium">Accent color</p>
      <div className="flex flex-wrap items-center gap-2">
        {ACCENTS.map(([color, name]) => (
          <button
            key={color}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={accent === color}
            onClick={() => update({ accent: color })}
            className={cx(
              "size-10 rounded-full border border-field",
              accent === color && "ring-2 ring-link ring-offset-2 ring-offset-surface",
            )}
            style={{ backgroundColor: color }}
          />
        ))}
        <Field label="Custom accent color" hideLabel>
          {(control) => (
            <input
              {...control}
              type="color"
              title="Custom color"
              value={accent}
              onChange={(event) => update({ accent: event.target.value })}
              className="h-10 w-14 cursor-pointer rounded-xl border border-field bg-surface p-1"
            />
          )}
        </Field>
      </div>
    </div>
  );
}

function DataSection() {
  const replaceAll = useStore((s) => s.replaceAll);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  const exportBackup = () => {
    const json = serializeBackup(pickData(useStore.getState()));
    downloadBlob(
      new Blob([json], { type: "application/json" }),
      `invoice-builder-backup-${todayIso()}.json`,
    );
  };

  return (
    <Section
      title="Your data"
      description="Stored only in this browser, encrypted with your password."
    >
      <p className="mb-5 text-sm text-muted">
        Clearing browsing data deletes everything, so export a backup now and then. It also rescues
        you if you forget your password. The backup file itself is not encrypted, so keep it
        somewhere private.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={exportBackup}>
          <Download className="size-4" aria-hidden />
          Export backup
        </Button>
        <Button variant="secondary" onClick={() => input.current?.click()}>
          <Upload className="size-4" aria-hidden />
          Restore backup
        </Button>
        <Button variant="dangerGhost" onClick={() => setIsClearing(true)}>
          <Trash2 className="size-4" aria-hidden />
          Clear all data
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        aria-label="Backup file"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          try {
            setPending(parseBackup(await file.text()));
          } catch (error) {
            toast(error instanceof Error ? error.message : "That file could not be read.", {
              tone: "error",
            });
          }
        }}
      />
      {pending && (
        <Dialog title="Restore this backup?" onClose={() => setPending(null)}>
          <p className="mb-5 text-sm">
            It contains {count(pending.invoices.length, "invoice")},{" "}
            {count(pending.clients.length, "client")} and{" "}
            {count(pending.savedItems.length, "saved item")}. It replaces everything currently in
            the app.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                replaceAll(pending);
                setPending(null);
                toast("Backup restored.");
              }}
            >
              Replace with backup
            </Button>
          </div>
        </Dialog>
      )}
      {isClearing && (
        <Dialog title="Clear all data?" onClose={() => setIsClearing(false)}>
          <p className="mb-5 text-sm">
            This deletes your details, clients, saved items and every invoice from this browser. It
            cannot be undone unless you have a backup.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={exportBackup}>
              Export backup first
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                replaceAll(emptyData());
                setIsClearing(false);
                toast("All data cleared.");
              }}
            >
              Clear all data
            </Button>
          </div>
        </Dialog>
      )}
    </Section>
  );
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
