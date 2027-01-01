import type { DisplayStatus } from "@/lib/invoice-view";

const STYLES: Record<DisplayStatus, [label: string, className: string]> = {
  draft: ["Draft", "bg-band text-muted"],
  sent: ["Sent", "bg-info-soft text-info"],
  overdue: ["Overdue", "bg-danger-soft text-danger"],
  paid: ["Paid", "bg-success-soft text-success"],
};

export function StatusBadge({ status }: { status: DisplayStatus }) {
  const [label, className] = STYLES[status];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs ${className}`}>{label}</span>
  );
}
