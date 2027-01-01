"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AlertTriangle } from "lucide-react";
import { RECOVERY_KEY, STORAGE_KEY, useStorageProblem, useStore } from "@/lib/store";
import { downloadBlob } from "@/lib/download";
import { Button } from "./ui/controls";

const subscribe = (onChange: () => void) => useStore.persist.onFinishHydration(onChange);

/** Holds pages back until localStorage is read, and keeps tabs in sync. */
export function StoreGate({ children }: { children: React.ReactNode }) {
  const ready = useSyncExternalStore(
    subscribe,
    () => useStore.persist.hasHydrated(),
    () => false,
  );

  useEffect(() => {
    void useStore.persist.rehydrate();
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue !== null) void useStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  if (!ready) {
    return (
      <p className="py-16 text-center text-muted" role="status">
        Loading your invoices…
      </p>
    );
  }
  return (
    <>
      <StorageProblemBanner />
      {children}
    </>
  );
}

function StorageProblemBanner() {
  const problem = useStorageProblem((s) => s.problem);
  if (!problem) return null;

  const downloadUnreadable = () => {
    const raw = localStorage.getItem(RECOVERY_KEY) ?? "";
    downloadBlob(new Blob([raw], { type: "application/json" }), "invoice-builder-unreadable.json");
  };

  return (
    <div
      role="alert"
      className="mb-6 flex flex-wrap items-center gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger"
    >
      <AlertTriangle className="size-5 shrink-0" aria-hidden />
      {problem === "write-failed" ? (
        <p className="flex-1">
          Your latest changes are not being saved because this browser’s storage is full or blocked.
          Export a backup from Settings before closing this tab.
        </p>
      ) : (
        <>
          <p className="flex-1">
            Your saved data could not be read, so the app started empty. The original was kept;
            download it before doing anything else.
          </p>
          <Button variant="secondary" size="sm" onClick={downloadUnreadable}>
            Download original data
          </Button>
        </>
      )}
    </div>
  );
}
