"use client";

import { create } from "zustand";
import { X } from "lucide-react";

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
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 md:bottom-6"
    >
      {toasts.map(({ id, message, tone, action }) => (
        <div
          key={id}
          className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-lg py-2 pl-4 pr-2 text-sm text-white shadow-lg ${tone === "error" ? "bg-danger" : "bg-ink"}`}
        >
          <span>{message}</span>
          {action && (
            <button
              type="button"
              className="shrink-0 rounded px-2 py-1 font-extrabold underline underline-offset-2 hover:bg-white/15"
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
            className="shrink-0 rounded p-1 hover:bg-white/15"
            onClick={() => dismiss(id)}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
