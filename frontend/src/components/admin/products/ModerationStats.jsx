import {
  Clock,
  CircleCheck,
  CircleX,
  Package,
} from "lucide-react";

const cards = [
  {
    key: "pending",
    label: "Pending Review",
    icon: Clock,
  },
  {
    key: "approved",
    label: "Approved",
    icon: CircleCheck,
  },
  {
    key: "rejected",
    label: "Rejected",
    icon: CircleX,
  },
  {
    key: "total",
    label: "Total Submissions",
    icon: Package,
  },
];

export default function ModerationStats({
  stats,
  loading,
  status,
  onFilter,
}) {
  return (
    <div className="am-stats">
      {cards.map((card) => {
        const Icon = card.icon;

        const filter =
          card.key === "total"
            ? "all"
            : card.key;

        return (
          <button
            type="button"
            key={card.key}
            className={
              `am-stat am-stat-${card.key} ` +
              (status === filter
                ? "am-stat-selected"
                : "")
            }
            aria-pressed={
              status === filter
            }
            onClick={() =>
              onFilter(filter)
            }
          >
            <div className="am-stat-top">
              <span>{card.label}</span>
              <Icon size={23} />
            </div>

            <strong>
              {loading
                ? "..."
                : stats?.[card.key] ?? "—"}
            </strong>

            <small>
              View products
            </small>
          </button>
        );
      })}
    </div>
  );
}
