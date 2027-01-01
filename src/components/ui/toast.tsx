"use client";

import { create } from "zustand";
import { X } from "lucide-react";
import { useVault } from "@/lib/vault";

interface Toast {
  id: number;
  message: string;
  tone: "info" | "error";
  action?: { label: string; onClick: () => void };
}

const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }));
let nextId = 1;

const dismiss = (id: number) =>
  useToasts.setState((s) => ({ toasts: s.toasts.filter((toast) => toast.id !== id) }));

export function toast(message: string, options: Partial<Omit<Toast, "id" | "message">> = {}) {
  const entry: Toast = { id: nextId++, message, tone: "info", ...options };
  useToasts.setState((s) => ({ toasts: [...s.toasts.slice(-2), entry] }));
  setTimeout(() => dismiss(entry.id), entry.action || entry.tone === "error" ? 9000 : 4000);
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  // Messages name invoices and clients, so none may show on the lock screen.
  const isOpen = useVault((s) => s.status === "open");
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 lg:bottom-6"
    >
      {(isOpen ? toasts : []).map(({ id, message, tone, action }) => (
        <div
          key={id}
          className={`pointer-events-auto flex max-w-md animate-rise items-center gap-3 rounded-2xl py-2.5 pl-4 pr-2 text-sm text-white shadow-float ${tone === "error" ? "bg-[#98201a]" : "bg-[#17231c] dark:bg-[#2a382f]"}`}
        >
          <span>{message}</span>
          {action && (
            <button
              type="button"
              className="shrink-0 rounded-lg px-2.5 py-1.5 font-medium text-[#b6f36b] hover:bg-white/10"
              onClick={() => {
                dismiss(id);
                action.onClick();
              }}
            >
              {action.label}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            className="shrink-0 rounded-lg p-1.5 hover:bg-white/10"
            onClick={() => dismiss(id)}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
