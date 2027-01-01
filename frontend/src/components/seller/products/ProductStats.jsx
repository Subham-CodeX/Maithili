import {
  Package,
  CircleCheck,
  FileText,
  Clock,
  Boxes,
  TriangleAlert,
  CircleX,
  Archive,
} from "lucide-react";

export default function ProductStats({
  stats,
  loading,
}) {
  const cards = [
    {
      label: "Total Products",
      value: stats?.totalProducts,
      icon: Package,
      tone: "maroon",
    },
    {
      label: "Approved",
      value: stats?.approved,
      icon: CircleCheck,
      tone: "green",
    },
    {
      label: "Draft Products",
      value: stats?.draft,
      icon: FileText,
      tone: "maroon",
    },
    {
      label: "Pending Review",
      value: stats?.pending,
      icon: Clock,
      tone: "gold",
    },
    {
      label: "Rejected",
      value: stats?.rejected,
      icon: CircleX,
      tone: "red",
    },
    {
      label: "Archived",
      value: stats?.archived,
      icon: Archive,
      tone: "maroon",
    },
    {
      label: "Available Stock",
      value: stats?.availableStock,
      icon: Boxes,
      tone: "green",
    },
    {
      label: "Low Stock Variants",
      value: stats?.lowStockVariants,
      icon: TriangleAlert,
      tone: "gold",
    },
    {
      label: "Out of Stock Variants",
      value: stats?.outOfStockVariants,
      icon: Package,
      tone: "red",
    },
  ];

  return (
    <div className="sp-stats-grid">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <article
            className="sp-stat-card"
            key={card.label}
          >
            <div
              className={`sp-stat-icon ${card.tone}`}
            >
              <Icon size={21} />
            </div>

            <div>
              <p>{card.label}</p>

              <h3>
                {loading
                  ? "..."
                  : card.value ?? "—"}
              </h3>
            </div>
          </article>
        );
      })}
    </div>
  );
}