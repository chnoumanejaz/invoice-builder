import { create } from "zustand";
import { deriveKey, open, seal, type SealedVault, type VaultKey } from "./crypto";
import { emptyData } from "./defaults";
import { dataSchema, type AppData } from "./schema";
import { pickData, useStore } from "./store";

/** Encrypted data. */
export const VAULT_KEY = "invoice-builder-vault";
/** Where the app kept unencrypted data before it had a password. */
export const LEGACY_KEY = "invoice-builder";
/** Lives in sessionStorage: survives a reload, gone when the tab closes. */
const SESSION_KEY = "invoice-builder-session";
const CHANNEL = "invoice-builder";

export type VaultStatus =
  | "loading"
  /** Encryption needs https (or localhost). */
  | "unsupported"
  /** No password yet. */
  | "setup"
  | "locked"
  | "open"
  /** Decrypted or legacy data exists but does not look like ours. */
  | "damaged";

interface VaultState {
  status: VaultStatus;
  /** During setup: unencrypted data from before passwords is waiting. */
  hasExistingData: boolean;
  saveFailed: boolean;
  /** The unreadable text, offered as a download while "damaged". */
  damagedText: string;
  /**
   * Unencrypted data written after this browser already had a password, by a
   * tab still running the version without one. Kept until the user decides.
   */
  strayData: AppData | null;
}

export const useVault = create<VaultState>(() => ({
  status: "loading",
  hasExistingData: false,
  saveFailed: false,
  damagedText: "",
  strayData: null,
}));

let key: VaultKey | null = null;
/** True while loading data into the store, so loading never triggers a save. */
let isLoading = false;
let isDirty = false;
let writing: Promise<void> | null = null;

function readVault(): SealedVault | null {
  const raw = localStorage.getItem(VAULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function rememberKey(next: VaultKey) {
  key = next;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  } catch {
    // Without sessionStorage the password is simply asked for after a reload.
  }
}

function recallKey(): VaultKey | null {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
}

function forgetKey() {
  key = null;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing was remembered.
  }
}

function load(data: AppData) {
  isLoading = true;
  useStore.setState(data);
  isLoading = false;
}

function parseData(text: string): AppData | null {
  try {
    const result = dataSchema.safeParse(JSON.parse(text));
    if (!result.success) console.error("Saved data is not valid", result.error);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Shows decrypted data, or the recovery screen. Never overwrites what is stored. */
function present(text: string) {
  const data = parseData(text);
  if (data) {
    load(data);
    useVault.setState({ status: "open", damagedText: "", strayData: findStrayData(data) });
  } else {
    useVault.setState({ status: "damaged", damagedText: text });
  }
}

function findStrayData(current: AppData): AppData | null {
  const text = legacyText();
  const stray = text === null ? null : parseData(text);
  if (stray && JSON.stringify(stray) === JSON.stringify(current)) {
    localStorage.removeItem(LEGACY_KEY);
    return null;
  }
  return stray;
}

export function discardStrayData(): void {
  localStorage.removeItem(LEGACY_KEY);
  useVault.setState({ strayData: null });
}

/** The data inside the old unencrypted format, as text. */
function legacyText(): string | null {
  const raw = localStorage.getItem(LEGACY_KEY);
  if (raw === null) return null;
  try {
    return JSON.stringify(JSON.parse(raw).state) ?? raw;
  } catch {
    return raw;
  }
}

export async function startVault(): Promise<void> {
  if (!globalThis.crypto?.subtle) {
    useVault.setState({ status: "unsupported" });
    return;
  }
  const vault = readVault();
  if (!vault) {
    const text = legacyText();
    if (text !== null && !parseData(text)) {
      useVault.setState({ status: "damaged", damagedText: text });
    } else {
      useVault.setState({ status: "setup", hasExistingData: text !== null });
    }
    return;
  }
  const remembered = recallKey();
  const text = remembered && (await open(remembered, vault));
  if (remembered && text !== null) {
    rememberKey(remembered);
    present(text);
  } else {
    forgetKey();
    useVault.setState({ status: "locked" });
  }
}

/** First run: encrypts any existing data, then removes the plain copy. */
export async function createPassword(password: string): Promise<void> {
  const next = await deriveKey(password);
  const text = legacyText();
  const data = (text !== null && parseData(text)) || emptyData();
  const json = JSON.stringify(data);
  localStorage.setItem(VAULT_KEY, JSON.stringify(await seal(next, json)));

  // Only drop the plain copy once the encrypted one is proven readable.
  const saved = readVault();
  if (!saved || (await open(next, saved)) !== json) {
    localStorage.removeItem(VAULT_KEY);
    throw new Error("The encrypted copy could not be verified");
  }
  localStorage.removeItem(LEGACY_KEY);
  rememberKey(next);
  load(data);
  useVault.setState({ status: "open", hasExistingData: false });
}

/** Returns false when the password is wrong. */
export async function unlock(password: string): Promise<boolean> {
  const vault = readVault();
  if (!vault) {
    await startVault();
    return true;
  }
  const candidate = await deriveKey(password, vault.salt, vault.iterations);
  const text = await open(candidate, vault);
  if (text === null) return false;
  rememberKey(candidate);
  present(text);
  return true;
}

export async function changePassword(current: string, next: string): Promise<boolean> {
  if (!key) return false;
  const check = await deriveKey(current, key.salt, key.iterations);
  if (check.raw !== key.raw) return false;
  const nextKey = await deriveKey(next);
  // Let a running save finish, or it could overwrite this with the old key.
  await flush();
  const sealed = await seal(nextKey, JSON.stringify(pickData(useStore.getState())));
  localStorage.setItem(VAULT_KEY, JSON.stringify(sealed));
  rememberKey(nextKey);
  // Covers anything edited while the new copy was being encrypted.
  save();
  await flush();
  return !useVault.getState().saveFailed;
}

function closeVault() {
  forgetKey();
  isDirty = false;
  load(emptyData());
}

/** Locks this tab and every other open one. False if changes are unsaved. */
export async function lock(): Promise<boolean> {
  await flush();
  // Stay open if the latest changes could not be stored, or they would be lost.
  if (useVault.getState().saveFailed) return false;
  broadcast("lock");
  closeVault();
  useVault.setState({ status: "locked" });
  return true;
}

/** The way out of a forgotten password: deletes everything in this browser. */
export function eraseEverything(): void {
  closeVault();
  localStorage.removeItem(VAULT_KEY);
  localStorage.removeItem(LEGACY_KEY);
  useVault.setState({
    status: "setup",
    hasExistingData: false,
    saveFailed: false,
    damagedText: "",
    strayData: null,
  });
}

function save() {
  isDirty = true;
  writing ??= write();
}

async function write(): Promise<void> {
  // Gathers changes made in the same tick, and lets `writing` be assigned.
  await null;
  while (isDirty && key) {
    isDirty = false;
    try {
      const sealed = await seal(key, JSON.stringify(pickData(useStore.getState())));
      // Locked or given a new password meanwhile: this copy is out of date.
      if (key?.salt !== sealed.salt) continue;
      localStorage.setItem(VAULT_KEY, JSON.stringify(sealed));
      useVault.setState({ saveFailed: false });
    } catch (error) {
      console.error("Changes could not be saved", error);
      useVault.setState({ saveFailed: true });
    }
  }
  writing = null;
}

export async function flush(): Promise<void> {
  while (writing) await writing;
}

function broadcast(message: "lock") {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage(message);
  channel.close();
}

/** Saves changes, follows other tabs. Returns a function that stops it. */
export function watchVault(): () => void {
  const stopSaving = useStore.subscribe(() => {
    if (!isLoading && useVault.getState().status === "open") save();
  });

  const onStorage = async (event: StorageEvent) => {
    if (event.key !== VAULT_KEY && event.key !== null) return;
    const vault = readVault();
    if (!vault || useVault.getState().status !== "open" || !key) {
      closeVault();
      await startVault();
      return;
    }
    const text = await open(key, vault);
    if (text !== null) {
      present(text);
    } else {
      // The password was changed in another tab.
      closeVault();
      useVault.setState({ status: "locked" });
    }
  };

  // Saving takes a few milliseconds, so this almost never shows.
  const onLeave = (event: BeforeUnloadEvent) => {
    if (writing) event.preventDefault();
  };

  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
  if (channel) {
    channel.onmessage = (event) => {
      if (event.data === "lock" && useVault.getState().status === "open") {
        closeVault();
        useVault.setState({ status: "locked" });
      }
    };
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener("beforeunload", onLeave);
  return () => {
    stopSaving();
    channel?.close();
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("beforeunload", onLeave);
  };
}
