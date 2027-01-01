import type { DisplayStatus } from "@/lib/invoice-view";

const STYLES: Record<DisplayStatus, [label: string, className: string]> = {
  draft: ["Draft", "bg-sunken text-muted"],
  sent: ["Sent", "bg-info-soft text-info"],
  overdue: ["Overdue", "bg-danger-soft text-danger"],
  paid: ["Paid", "bg-success-soft text-success"],
};

export function StatusBadge({ status }: { status: DisplayStatus }) {
  const [label, className] = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${className}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  );
}
