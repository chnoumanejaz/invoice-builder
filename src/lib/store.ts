import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { todayIso } from "./dates";
import { duplicateOf, emptyData, isBlankDraft, newInvoice } from "./defaults";
import { newId } from "./id";
import { parseInvoiceNumber } from "./numbering";
import {
  dataSchema,
  type AppData,
  type Client,
  type Invoice,
  type InvoiceStatus,
  type SavedItem,
  type Settings,
} from "./schema";

export const STORAGE_KEY = "invoice-builder";
/** Unreadable data is moved here instead of being overwritten. */
export const RECOVERY_KEY = "invoice-builder-unreadable";

interface Actions {
  updateSettings: (patch: Partial<Settings>) => void;
  setLogo: (dataUrl: string | null) => void;
  saveClient: (client: Client) => void;
  deleteClient: (id: string) => void;
  saveSavedItem: (item: SavedItem) => void;
  deleteSavedItem: (id: string) => void;
  createInvoice: () => string;
  duplicateInvoice: (id: string) => string | null;
  /** Adds the invoice, or replaces the one with the same id. */
  putInvoice: (invoice: Invoice) => void;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  setInvoiceStatus: (id: string, status: InvoiceStatus) => void;
  /** Makes sure a number that has left the app is never handed out again. */
  reserveNumber: (id: string) => void;
  deleteInvoice: (id: string) => void;
  replaceAll: (data: AppData) => void;
}

export type AppStore = AppData & Actions;

export type StorageProblem = "write-failed" | "unreadable" | null;

export const useStorageProblem = create<{ problem: StorageProblem }>(() => ({ problem: null }));

const reportProblem = (problem: StorageProblem) => {
  if (useStorageProblem.getState().problem !== problem) useStorageProblem.setState({ problem });
};

const storage: PersistStorage<AppData> = {
  getItem: (name) => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(name);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return { state: dataSchema.parse(parsed.state), version: parsed.version };
    } catch (error) {
      console.error("Saved data could not be read", error);
      if (raw !== null) {
        try {
          localStorage.setItem(RECOVERY_KEY, raw);
        } catch {
          // Nothing more can be done; the banner tells the user.
        }
      }
      reportProblem("unreadable");
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, JSON.stringify(value));
      if (useStorageProblem.getState().problem === "write-failed") reportProblem(null);
    } catch (error) {
      console.error("Changes could not be saved", error);
      reportProblem("write-failed");
    }
  },
  removeItem: (name) => localStorage.removeItem(name),
};

export function pickData(state: AppData): AppData {
  const { settings, logos, clients, savedItems, invoices } = state;
  return { settings, logos, clients, savedItems, invoices };
}

function upsert<T extends { id: string }>(list: T[], value: T): T[] {
  return list.some((entry) => entry.id === value.id)
    ? list.map((entry) => (entry.id === value.id ? value : entry))
    : [...list, value];
}

const without = <T extends { id: string }>(list: T[], id: string) =>
  list.filter((entry) => entry.id !== id);

function withReservedNumber(settings: Settings, number: string): Settings {
  const used = parseInvoiceNumber(number, settings.numberPrefix);
  return used !== null && used >= settings.nextNumber
    ? { ...settings, nextNumber: used + 1 }
    : settings;
}

export const useStore = create<AppStore>()(
  persist<AppStore, [], [], AppData>(
    (set, get) => ({
      ...emptyData(),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      setLogo: (dataUrl) =>
        set((s) => {
          const logoId = dataUrl ? newId() : null;
          const inUse = new Set(s.invoices.map((invoice) => invoice.sender.logoId));
          const logos = Object.fromEntries(
            Object.entries(s.logos).filter(([id]) => inUse.has(id)),
          );
          if (logoId && dataUrl) logos[logoId] = dataUrl;
          return { logos, settings: { ...s.settings, logoId } };
        }),

      saveClient: (client) => set((s) => ({ clients: upsert(s.clients, client) })),
      deleteClient: (id) => set((s) => ({ clients: without(s.clients, id) })),

      saveSavedItem: (item) => set((s) => ({ savedItems: upsert(s.savedItems, item) })),
      deleteSavedItem: (id) => set((s) => ({ savedItems: without(s.savedItems, id) })),

      createInvoice: () => {
        const data = pickData(get());
        const blank = data.invoices.find(isBlankDraft);
        const others = blank ? without(data.invoices, blank.id) : data.invoices;
        const invoice = newInvoice({ ...data, invoices: others });
        set({ invoices: [...others, invoice] });
        return invoice.id;
      },

      duplicateInvoice: (id) => {
        const data = pickData(get());
        const original = data.invoices.find((invoice) => invoice.id === id);
        if (!original) return null;
        const copy = duplicateOf(original, data);
        set({ invoices: [...data.invoices, copy] });
        return copy.id;
      },

      putInvoice: (invoice) => set((s) => ({ invoices: upsert(s.invoices, invoice) })),

      updateInvoice: (id, patch) =>
        set((s) => ({
          invoices: s.invoices.map((invoice) =>
            invoice.id === id ? { ...invoice, ...patch } : invoice,
          ),
        })),

      setInvoiceStatus: (id, status) => {
        get().updateInvoice(id, { status, paidDate: status === "paid" ? todayIso() : null });
        if (status !== "draft") get().reserveNumber(id);
      },

      reserveNumber: (id) =>
        set((s) => {
          const invoice = s.invoices.find((entry) => entry.id === id);
          return invoice ? { settings: withReservedNumber(s.settings, invoice.number) } : s;
        }),

      deleteInvoice: (id) => set((s) => ({ invoices: without(s.invoices, id) })),

      replaceAll: (data) => set(pickData(data)),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage,
      partialize: pickData,
      // Loaded by <StoreGate> after mount, so static HTML and client agree.
      skipHydration: true,
    },
  ),
);
