"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { parseNumber, roundTo } from "@/lib/money";

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

const BUTTON_VARIANTS = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-field bg-surface text-ink hover:bg-sunken",
  ghost: "text-muted hover:bg-sunken hover:text-ink",
  lime: "bg-lime text-on-lime hover:brightness-95",
  danger: "bg-[#b3261e] text-white hover:bg-[#98201a]",
  dangerGhost: "text-danger hover:bg-danger-soft",
};
const BUTTON_SIZES = {
  sm: "min-h-9 rounded-lg px-3",
  md: "min-h-11 rounded-xl px-4",
  lg: "min-h-13 rounded-2xl px-5 text-base",
};

export function buttonClass(
  variant: keyof typeof BUTTON_VARIANTS = "primary",
  size: keyof typeof BUTTON_SIZES = "md",
): string {
  return cx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
    BUTTON_SIZES[size],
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
  size?: keyof typeof BUTTON_SIZES;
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
        "inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

export const fieldClass =
  // 16px text on phones, or iOS zooms the page when a field is focused.
  "min-h-11 w-full min-w-0 rounded-xl border border-field bg-surface px-3.5 py-2.5 text-base text-ink transition-[border-color,box-shadow] placeholder:text-muted/80 hover:border-muted focus:border-link focus:outline-none focus:ring-3 focus:ring-link/20 disabled:border-line disabled:bg-sunken/60 disabled:text-muted md:text-sm";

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
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-medium"}>
        {label}
      </label>
      {children({ id, "aria-describedby": message ? `${id}-hint` : undefined })}
      {message && (
        <p id={`${id}-hint`} className={cx("mt-1.5 text-sm", error ? "text-danger" : "text-muted")}>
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
        <div className="relative">
          <select
            {...props}
            {...control}
            className={cx(fieldClass, "appearance-none truncate pr-10")}
            onChange={(event) => onValue(event.target.value)}
          >
            {children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
        </div>
      )}
    </Field>
  );
}

export function PasswordField({
  label,
  hint,
  error,
  onValue,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "onChange"> & { onValue: (value: string) => void }) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <Field {...{ label, hint, error }}>
      {(control) => (
        <div className="relative">
          <input
            maxLength={200}
            {...props}
            {...control}
            type={isVisible ? "text" : "password"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            className={cx(fieldClass, "min-h-13 pr-13 md:text-base", error && "border-danger")}
            onChange={(event) => onValue(event.target.value)}
          />
          <IconButton
            label={isVisible ? "Hide password" : "Show password"}
            className="absolute right-1.5 top-1.5"
            onClick={() => setIsVisible(!isVisible)}
          >
            <Icon className="size-5" aria-hidden />
          </IconButton>
        </div>
      )}
    </Field>
  );
}

/** Pill-shaped single choice. Scrolls sideways when it does not fit. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onValue,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onValue: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onValue(option.value)}
          className={cx(
            "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors",
            option.value === value
              ? "bg-primary font-medium text-on-primary"
              : "text-muted hover:bg-sunken hover:text-ink",
          )}
        >
          {option.label}
          {option.count !== undefined && (
            <span className="tabular-nums opacity-70">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  label,
  hint,
  checked,
  onChecked,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChecked: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="mt-0.5 text-sm text-muted">
            {hint}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChecked(!checked)}
        className={cx(
          "relative flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors after:absolute after:-inset-2",
          checked ? "border-primary bg-primary" : "border-field bg-sunken",
        )}
      >
        <span
          className={cx(
            "size-5 rounded-full transition-transform",
            checked ? "translate-x-5 bg-on-primary" : "bg-muted",
          )}
        />
      </button>
    </div>
  );
}

/** Initials, to make people in a list easy to tell apart. */
export function Avatar({ name }: { name: string }) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-xs font-semibold text-muted"
    >
      {initials || "?"}
    </span>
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
    <section
      className={cx("rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-6", className)}
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-semibold tracking-tight">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 lg:mb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  icon,
  children,
  action,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-14 text-center shadow-card">
      {icon && (
        <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-lime text-on-lime [&>svg]:size-6">
          {icon}
        </span>
      )}
      <p className="text-lg font-semibold tracking-tight">{title}</p>
      <p className="mb-6 mt-1 max-w-sm text-pretty text-sm text-muted">{children}</p>
      {action}
    </div>
  );
}
