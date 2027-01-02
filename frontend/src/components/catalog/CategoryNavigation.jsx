import {
  LayoutGrid,
} from "lucide-react";

export default function CategoryNavigation({
  categories = [],
  selectedCategory = "",
  selectedSubcategory = "",
  loading = false,
  error = "",
  onRetry,
  onChange,
}) {
  const activeCategory =
    categories.find(
      (category) =>
        category.slug ===
        selectedCategory
    );

  if (loading) {
    return (
      <div
        className="pc-category-loading"
        role="status"
      >
        Loading collections...
      </div>
    );
  }

  if (error) {
    return (
      <div className="pc-inline-error">
        <span>{error}</span>

        <button
          type="button"
          onClick={onRetry}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <nav
      className="pc-category-navigation"
      aria-label="Product categories"
    >
      <div className="pc-category-list">
        <button
          type="button"
          className={
            !selectedCategory
              ? "pc-category active"
              : "pc-category"
          }
          aria-pressed={
            !selectedCategory
          }
          onClick={() =>
            onChange("", "")
          }
        >
          <LayoutGrid size={17} />
          All Products
        </button>

        {categories.map(
          (category) => (
            <button
              key={category._id}
              type="button"
              className={
                selectedCategory ===
                category.slug
                  ? "pc-category active"
                  : "pc-category"
              }
              aria-pressed={
                selectedCategory ===
                category.slug
              }
              onClick={() =>
                onChange(
                  category.slug,
                  ""
                )
              }
            >
              {category.name}
            </button>
          )
        )}
      </div>

      {activeCategory
        ?.subcategories
        ?.length > 0 && (
        <div className="pc-subcategory-list">
          <button
            type="button"
            aria-pressed={
              !selectedSubcategory
            }
            className={
              !selectedSubcategory
                ? "pc-subcategory active"
                : "pc-subcategory"
            }
            onClick={() =>
              onChange(
                selectedCategory,
                ""
              )
            }
          >
            All {activeCategory.name}
          </button>

          {activeCategory
            .subcategories
            .map((subcategory) => (
              <button
                key={subcategory._id}
                type="button"
                aria-pressed={
                  selectedSubcategory ===
                  subcategory.slug
                }
                className={
                  selectedSubcategory ===
                  subcategory.slug
                    ? "pc-subcategory active"
                    : "pc-subcategory"
                }
                onClick={() =>
                  onChange(
                    selectedCategory,
                    subcategory.slug
                  )
                }
              >
                {subcategory.name}
              </button>
            ))}
        </div>
      )}
    </nav>
  );
}
