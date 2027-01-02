import {
  X,
} from "lucide-react";

import {
  FILTER_LABELS,
} from "../../utils/catalogUtils";

export default function ActiveFilters({
  params,
  categories = [],
  onRemove,
  onClear,
}) {
  const category =
    categories.find(
      (item) =>
        item.slug ===
        params.get("category")
    );

  const subcategory =
    category?.subcategories?.find(
      (item) =>
        item.slug ===
        params.get("subcategory")
    );

  const filters =
    Object.entries(FILTER_LABELS)
      .filter(([key]) =>
        params.has(key)
      );

  if (!filters.length) {
    return null;
  }

  const getValue = (key) => {
    const value =
      params.get(key);

    switch (key) {
      case "category":
        return (
          category?.name ||
          value
        );

      case "subcategory":
        return (
          subcategory?.name ||
          value
        );

      case "minPrice":
      case "maxPrice":
        return `₹${value}`;

      case "inStock":
      case "featured":
        return "Yes";

      default:
        return value;
    }
  };

  return (
    <div
      className="pc-active-filters"
      aria-label="Active filters"
    >
      {filters.map(
        ([key, label]) => (
          <button
            key={key}
            type="button"
            className="pc-filter-chip"
            aria-label={`Remove ${label} filter`}
            onClick={() =>
              onRemove(key)
            }
          >
            <span>
              {label}: {getValue(key)}
            </span>

            <X size={14} />
          </button>
        )
      )}

      <button
        type="button"
        className="pc-text-button"
        onClick={onClear}
      >
        Clear All
      </button>
    </div>
  );
}
