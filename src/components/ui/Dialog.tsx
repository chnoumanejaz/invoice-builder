"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "./controls";

/**
 * Mount it to open it. A sheet from the bottom on phones, centered elsewhere.
 * Focus trapping and Escape come from <dialog>.
 */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="mx-auto mb-0 mt-auto max-h-[92dvh] w-full max-w-full animate-rise overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-surface px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-float backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-xl sm:rounded-3xl sm:px-7 sm:pb-7"
    >
      <div className="sticky top-0 z-10 -mx-1 mb-3 flex items-center justify-between gap-4 bg-surface px-1 pb-2 pt-4 sm:pt-6">
        <h2 id={titleId} className="text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <IconButton label="Close" className="-mr-2" onClick={onClose}>
          <X className="size-5" aria-hidden />
        </IconButton>
      </div>
      {children}
    </dialog>
  );
}
