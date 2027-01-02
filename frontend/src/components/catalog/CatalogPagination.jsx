import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  getPaginationItems,
} from "../../utils/catalogUtils";

export default function CatalogPagination({
  pagination,
  onChange,
}) {
  if (!pagination) {
    return null;
  }

  const {
    page,
    limit,
    total,
    totalPages,
  } = pagination;

  // Backend currently accepts
  // page numbers up to 1000.

  const accessiblePages =
    Math.min(totalPages, 1000);

  if (!total) {
    return null;
  }

  const start =
    page <= totalPages
      ? (page - 1) * limit + 1
      : 0;

  const end =
    Math.min(
      page * limit,
      total
    );

  const items =
    getPaginationItems(
      page,
      accessiblePages
    );

  return (
    <div className="pc-pagination-section">
      {start > 0 && (
        <p>
          Showing {start}–{end} of{" "}
          {total.toLocaleString("en-IN")} products
        </p>
      )}

      {page > accessiblePages ? (
        <button
          type="button"
          className="pc-outline-button"
          onClick={() =>
            onChange(1)
          }
        >
          Return to first page
        </button>
      ) : accessiblePages > 1 && (
        <nav
          className="pc-pagination"
          aria-label="Product pagination"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() =>
              onChange(page - 1)
            }
          >
            <ChevronLeft size={18} />
          </button>

          {items.map((item) =>
            typeof item === "number" ? (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item}`}
                aria-current={
                  item === page
                    ? "page"
                    : undefined
                }
                className={
                  item === page
                    ? "active"
                    : ""
                }
                onClick={() =>
                  onChange(item)
                }
              >
                {item}
              </button>
            ) : (
              <span key={item}>
                …
              </span>
            )
          )}

          <button
            type="button"
            aria-label="Next page"
            disabled={
              page >= accessiblePages
            }
            onClick={() =>
              onChange(page + 1)
            }
          >
            <ChevronRight size={18} />
          </button>
        </nav>
      )}

      {totalPages > 1000 && (
        <p>
          Refine your filters to
          explore additional products.
        </p>
      )}
    </div>
  );
}
