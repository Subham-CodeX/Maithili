import {
  SlidersHorizontal,
} from "lucide-react";

import {
  SORT_OPTIONS,
} from "../../utils/catalogUtils";

export default function CatalogToolbar({
  total = 0,
  loading = false,
  error = false,
  sort = "newest",
  hasSearch = false,
  filterCount = 0,
  onSort,
  onOpenFilters,
}) {
  const options =
    SORT_OPTIONS.filter(
      (option) =>
        option.value !==
          "relevance" ||
        hasSearch
    );

  return (
    <div className="pc-toolbar">
      <div
        className="pc-result-count"
        aria-live="polite"
      >
        {loading
          ? "Finding products..."
          : error
            ? "Products unavailable"
            : `${total.toLocaleString("en-IN")} ${total === 1 ? "product" : "products"} found`
        }
      </div>

      <div className="pc-toolbar-actions">
        <button
          type="button"
          className="pc-mobile-filter-button"
          onClick={onOpenFilters}
        >
          <SlidersHorizontal size={17} />

          Filters

          {filterCount > 0 && (
            <span>
              {filterCount}
            </span>
          )}
        </button>

        <label className="pc-sort">
          <span>Sort by:</span>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(event) =>
              onSort(
                event.target.value
              )
            }
          >
            {options.map(
              (option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              )
            )}
          </select>
        </label>
      </div>
    </div>
  );
}
