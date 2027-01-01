"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { parseNumber, roundTo } from "@/lib/money";

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

const BUTTON_VARIANTS = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "border border-field bg-surface text-ink hover:bg-canvas",
  ghost: "text-primary hover:bg-band",
  danger: "bg-danger text-white hover:opacity-90",
  dangerGhost: "text-danger hover:bg-danger-soft",
};

export function buttonClass(
  variant: keyof typeof BUTTON_VARIANTS = "primary",
  size: "md" | "sm" = "md",
): string {
  return cx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md disabled:cursor-not-allowed disabled:opacity-50",
    size === "md" ? "min-h-10 px-4 text-sm" : "min-h-8 px-3 text-sm",
    BUTTON_VARIANTS[variant],
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & {
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: "md" | "sm";
}) {
  return <button type={type} className={cx(buttonClass(variant, size), className)} {...props} />;
}

export function IconButton({
  label,
  className,
  ...props
}: Omit<ComponentProps<"button">, "aria-label"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-band hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

export const fieldClass =
  "min-h-10 w-full min-w-0 rounded-md border border-field bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 disabled:border-line disabled:bg-canvas disabled:text-muted md:text-sm";

/** A labelled control. `children` receives the id to put on the input. */
export function Field({
  label,
  hint,
  error,
  hideLabel,
  className,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
  className?: string;
  children: (control: { id: string; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1 block text-sm text-muted"}>
        {label}
      </label>
      {children({ id, "aria-describedby": message ? `${id}-hint` : undefined })}
      {message && (
        <p id={`${id}-hint`} className={cx("mt-1 text-sm", error ? "text-danger" : "text-muted")}>
          {message}
        </p>
      )}
    </div>
  );
}

type FieldProps = Pick<
  ComponentProps<typeof Field>,
  "label" | "hint" | "error" | "hideLabel" | "className"
>;

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  className,
  onValue,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "onChange"> & { onValue: (value: string) => void }) {
  return (
    <Field {...{ label, hint, error, hideLabel, className }}>
      {(control) => (
        <input
          maxLength={5000}
          {...props}
          {...control}
          aria-invalid={error ? true : undefined}
          className={cx(fieldClass, error && "border-danger")}
          onChange={(event) => onValue(event.target.value)}
        />
      )}
    </Field>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  hideLabel,
  className,
  onValue,
  rows = 3,
  ...props
}: FieldProps &
  Omit<ComponentProps<"textarea">, "onChange"> & { onValue: (value: string) => void }) {
  return (
    <Field {...{ label, hint, error, hideLabel, className }}>
      {(control) => (
        <textarea
          maxLength={5000}
          rows={rows}
          {...props}
          {...control}
          className={fieldClass}
          onChange={(event) => onValue(event.target.value)}
        />
      )}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  hideLabel,
  className,
  onValue,
  children,
  ...props
}: FieldProps & Omit<ComponentProps<"select">, "onChange"> & { onValue: (value: string) => void }) {
  return (
    <Field {...{ label, hint, error, hideLabel, className }}>
      {(control) => (
        <select
          {...props}
          {...control}
          className={fieldClass}
          onChange={(event) => onValue(event.target.value)}
        >
          {children}
        </select>
      )}
    </Field>
  );
}

const MAX_AMOUNT = 1e12;

/**
 * A number input that lets people type freely ("1,234.5") and only reports
 * valid values. `null` is possible only when `emptyIsNull` is set.
 */
export function NumberField({
  label,
  hint,
  hideLabel,
  className,
  value,
  onValue,
  decimals = 4,
  fixed = 0,
  max = MAX_AMOUNT,
  emptyIsNull = false,
  ...props
}: FieldProps &
  Omit<ComponentProps<"input">, "onChange" | "value"> & {
    value: number | null;
    onValue: (value: number | null) => void;
    /** Most decimals to show when the field is not being edited. */
    decimals?: number;
    /** Always show at least this many decimals. */
    fixed?: number;
    max?: number;
    emptyIsNull?: boolean;
  }) {
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && !isAcceptable(draft, max);

  const display = () => {
    if (value === null) return "";
    const plain = String(roundTo(value, decimals));
    const shownDecimals = plain.split(".")[1]?.length ?? 0;
    return shownDecimals < fixed ? roundTo(value, decimals).toFixed(fixed) : plain;
  };

  return (
    <Field
      {...{ label, hint, hideLabel, className }}
      error={invalid ? (max === MAX_AMOUNT ? "Enter a number" : `Enter 0 to ${max}`) : undefined}
    >
      {(control) => (
        <input
          inputMode="decimal"
          autoComplete="off"
          {...props}
          {...control}
          value={draft ?? display()}
          aria-invalid={invalid || undefined}
          className={cx(fieldClass, "tabular-nums", invalid && "border-danger")}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const text = event.target.value;
            setDraft(text);
            if (emptyIsNull && text.trim() === "") onValue(null);
            else if (isAcceptable(text, max)) onValue(parseNumber(text));
          }}
          onBlur={() => setDraft(null)}
        />
      )}
    </Field>
  );
}

function isAcceptable(text: string, max: number): boolean {
  const parsed = parseNumber(text);
  return parsed !== null && parsed >= 0 && parsed <= max;
}

export function Card({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("rounded-lg border border-line bg-surface p-4 md:p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-extrabold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-field px-6 py-12 text-center">
      <p className="font-extrabold">{title}</p>
      <p className="mx-auto mb-5 mt-1 max-w-md text-sm text-muted">{children}</p>
      {action}
    </div>
  );
}
