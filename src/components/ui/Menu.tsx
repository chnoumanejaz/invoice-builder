"use client";

import { useId, useRef, type ReactNode } from "react";
import { IconButton, cx } from "./controls";

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

/** A dropdown in the browser's top layer, so table scrolling cannot clip it. */
export function Menu({
  label,
  icon,
  items,
}: {
  label: string;
  icon: ReactNode;
  items: MenuItem[];
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);

  const place = () => {
    const panel = popover.current;
    const anchor = trigger.current?.getBoundingClientRect();
    if (!panel || !anchor || !panel.matches(":popover-open")) return;
    const { offsetHeight: height, offsetWidth: width } = panel;
    const fitsBelow = anchor.bottom + 4 + height <= window.innerHeight - 8;
    panel.style.top = `${Math.max(8, fitsBelow ? anchor.bottom + 4 : anchor.top - 4 - height)}px`;
    panel.style.left = `${Math.max(8, anchor.right - width)}px`;
  };

  return (
    <>
      <IconButton ref={trigger} label={label} popoverTarget={id}>
        {icon}
      </IconButton>
      <div
        ref={popover}
        id={id}
        popover="auto"
        onToggle={place}
        className="fixed inset-auto m-0 min-w-52 rounded-2xl border border-line bg-surface p-1.5 text-ink shadow-float"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            className={cx(
              "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-sunken",
              item.danger && "text-danger hover:bg-danger-soft",
            )}
            onClick={() => {
              popover.current?.hidePopover();
              item.onSelect();
            }}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
