type Status = "draft" | "sent" | "part_paid" | "paid" | "overdue";

const statusConfig: Record<Status, { label: string; dot: string }> = {
  draft: { label: "Draft", dot: "bg-muted-foreground" },
  sent: { label: "Sent", dot: "bg-brand" },
  part_paid: { label: "Part paid", dot: "bg-accent" },
  paid: { label: "Paid", dot: "bg-foreground" },
  overdue: { label: "Overdue", dot: "bg-brand-active" },
};

export function StatusBadge({ status }: { status: Status }) {
  const { label, dot } = statusConfig[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm text-foreground">
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export const STATUS_OPTIONS = Object.keys(statusConfig) as Status[];
