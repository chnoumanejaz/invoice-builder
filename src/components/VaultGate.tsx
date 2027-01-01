"use client";

import { useEffect } from "react";
import { AlertTriangle, Download } from "lucide-react";
import { serializeBackup } from "@/lib/backup";
import { todayIso } from "@/lib/dates";
import { downloadBlob } from "@/lib/download";
import { discardStrayData, startVault, useVault, watchVault } from "@/lib/vault";
import { LockScreen } from "./LockScreen";
import { Logo } from "./Logo";
import { Button } from "./ui/controls";

/** Shows the app only once the saved data has been decrypted. */
export function VaultGate({ children }: { children: React.ReactNode }) {
  const status = useVault((s) => s.status);

  useEffect(() => {
    const stop = watchVault();
    void startVault();
    return stop;
  }, []);

  if (status === "loading") {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center">
        <Logo className="size-12 animate-pulse" />
        <span className="sr-only">Loading</span>
      </div>
    );
  }
  if (status !== "open") return <LockScreen status={status} />;
  return (
    <>
      <StorageBanners />
      {children}
    </>
  );
}

function StorageBanners() {
  const saveFailed = useVault((s) => s.saveFailed);
  const strayData = useVault((s) => s.strayData);
  return (
    <>
      {saveFailed && (
        <Banner>
          <p className="flex-1 basis-64">
            Your latest changes are not being saved because this browser’s storage is full or
            blocked. Export a backup from Settings before closing this tab.
          </p>
        </Banner>
      )}
      {strayData && (
        <Banner>
          <p className="flex-1 basis-64">
            An older open tab saved changes without your password. Download them as a backup if you
            need them, then discard the unprotected copy.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              downloadBlob(
                new Blob([serializeBackup(strayData)], { type: "application/json" }),
                `invoice-builder-other-tab-${todayIso()}.json`,
              )
            }
          >
            <Download className="size-4" aria-hidden />
            Download
          </Button>
          <Button variant="dangerGhost" size="sm" onClick={discardStrayData}>
            Discard
          </Button>
        </Banner>
      )}
    </>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 bg-danger-soft px-4 py-3 text-sm text-danger sm:px-6"
    >
      <AlertTriangle className="size-5 shrink-0" aria-hidden />
      {children}
    </div>
  );
}
