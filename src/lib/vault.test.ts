import { beforeEach, describe, expect, it, vi } from "vitest";
import { deriveKey, open, seal } from "./crypto";
import { emptyClient, emptyData, newInvoice } from "./defaults";

class MemoryStorage {
  private map = new Map<string, string>();
  failWrites = false;
  getItem = (name: string) => this.map.get(name) ?? null;
  setItem = (name: string, value: string) => {
    if (this.failWrites) throw new Error("QuotaExceededError");
    this.map.set(name, value);
  };
  removeItem = (name: string) => void this.map.delete(name);
}

let local: MemoryStorage;

/** A fresh copy of the modules, as after a reload of the page. */
async function reload({ newTab = false } = {}) {
  vi.resetModules();
  if (newTab) vi.stubGlobal("sessionStorage", new MemoryStorage());
  const vault = await import("./vault");
  const { useStore } = await import("./store");
  vault.watchVault();
  await vault.startVault();
  return { ...vault, useStore, status: () => vault.useVault.getState().status };
}

beforeEach(() => {
  local = new MemoryStorage();
  vi.stubGlobal("localStorage", local);
  vi.stubGlobal("sessionStorage", new MemoryStorage());
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("BroadcastChannel", undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const existing = () => ({
  ...emptyData(),
  clients: [{ ...emptyClient(), company: "Acme" }],
  invoices: [newInvoice(emptyData())],
});
const storeLegacy = (state: unknown) =>
  local.setItem("invoice-builder", JSON.stringify({ state, version: 1 }));

describe("crypto", () => {
  it("opens only with the right password and unaltered data", async () => {
    const key = await deriveKey("1234", undefined, 1000);
    const sealed = await seal(key, "secret £");
    expect(JSON.stringify(sealed)).not.toContain("secret");
    expect(await open(await deriveKey("1234", sealed.salt, 1000), sealed)).toBe("secret £");
    expect(await open(await deriveKey("1235", sealed.salt, 1000), sealed)).toBeNull();
    expect(await open(key, { ...sealed, data: "AAAA" + sealed.data.slice(4) })).toBeNull();
  });
});

describe("vault", () => {
  it("encrypts data from before passwords and removes the plain copy", async () => {
    const data = existing();
    // Saved by the first version, which had no `repeat`.
    storeLegacy({ ...data, invoices: data.invoices.map((i) => ({ ...i, repeat: undefined })) });
    const app = await reload();
    expect(app.status()).toBe("setup");
    expect(app.useVault.getState().hasExistingData).toBe(true);

    await app.createPassword("1234");
    expect(app.status()).toBe("open");
    expect(app.useStore.getState()).toMatchObject(data);
    expect(local.getItem("invoice-builder")).toBeNull();
    expect(local.getItem(app.VAULT_KEY)).not.toContain("Acme");
  });

  it("keeps the plain copy when the encrypted one cannot be stored", async () => {
    storeLegacy(existing());
    const app = await reload();
    local.failWrites = true;
    await expect(app.createPassword("1234")).rejects.toThrow();
    expect(local.getItem("invoice-builder")).toContain("Acme");
  });

  it("saves edits, survives a reload, and asks again in a new tab", async () => {
    let app = await reload();
    await app.createPassword("1234");
    app.useStore.getState().saveClient({ ...emptyClient(), company: "Beta" });
    await app.flush();

    app = await reload();
    expect(app.status()).toBe("open");
    expect(app.useStore.getState().clients[0].company).toBe("Beta");

    app = await reload({ newTab: true });
    expect(app.status()).toBe("locked");
    expect(app.useStore.getState().clients).toEqual([]);
    expect(await app.unlock("9999")).toBe(false);
    expect(app.status()).toBe("locked");
    expect(await app.unlock("1234")).toBe(true);
    expect(app.useStore.getState().clients[0].company).toBe("Beta");
  });

  it("clears memory on lock without saving the emptiness", async () => {
    const app = await reload();
    await app.createPassword("1234");
    app.useStore.getState().saveClient({ ...emptyClient(), company: "Beta" });
    expect(await app.lock()).toBe(true);
    expect(app.useStore.getState().clients).toEqual([]);
    await app.flush();
    await app.unlock("1234");
    expect(app.useStore.getState().clients).toHaveLength(1);
  });

  it("refuses to lock when changes could not be saved", async () => {
    const app = await reload();
    await app.createPassword("1234");
    local.failWrites = true;
    app.useStore.getState().saveClient(emptyClient());
    expect(await app.lock()).toBe(false);
    expect(app.status()).toBe("open");
    expect(app.useVault.getState().saveFailed).toBe(true);
  });

  it("changes the password, including edits made meanwhile", async () => {
    let app = await reload();
    await app.createPassword("1234");
    expect(await app.changePassword("0000", "5678")).toBe(false);
    const changing = app.changePassword("1234", "5678");
    await new Promise((resolve) => setTimeout(resolve, 20));
    app.useStore.getState().saveClient({ ...emptyClient(), company: "Gamma" });
    expect(await changing).toBe(true);

    app = await reload({ newTab: true });
    expect(await app.unlock("1234")).toBe(false);
    expect(await app.unlock("5678")).toBe(true);
    expect(app.useStore.getState().clients[0].company).toBe("Gamma");
  });

  it("never overwrites data it cannot read", async () => {
    storeLegacy({ oops: 1 });
    const app = await reload();
    expect(app.status()).toBe("damaged");
    expect(app.useVault.getState().damagedText).toContain("oops");
    expect(local.getItem("invoice-builder")).toContain("oops");
  });

  it("surfaces data written later by an old tab without a password", async () => {
    let app = await reload();
    await app.createPassword("1234");
    storeLegacy(existing());
    app = await reload();
    expect(app.useVault.getState().strayData?.clients[0].company).toBe("Acme");
    app.discardStrayData();
    expect(local.getItem("invoice-builder")).toBeNull();
  });
});
