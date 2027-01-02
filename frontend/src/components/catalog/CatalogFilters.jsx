import {
  useState,
} from "react";

import {
  SlidersHorizontal,
  RefreshCw,
} from "lucide-react";

import {
  formatCatalogPrice,
  validatePriceRange,
} from "../../utils/catalogUtils";


function SelectFilter({
  label,
  value,
  options = [],
  onChange,
  disabled = false,
}) {
  const values = [
    ...new Set([
      ...options,
      ...(value ? [value] : []),
    ]),
  ];

  return (
    <label className="pc-filter-field">
      <span>{label}</span>

      <select
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(
            event.target.value
          )
        }
      >
        <option value="">
          All {label.toLowerCase()}
        </option>

        {values.map((option) => (
          <option
            key={option}
            value={option}
          >
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}


function PriceFilter({
  minPrice,
  maxPrice,
  priceRange,
  onChange,
}) {
  const [minimum, setMinimum] =
    useState(minPrice);

  const [maximum, setMaximum] =
    useState(maxPrice);

  const [error, setError] =
    useState("");

  const handleApply = (
    event
  ) => {
    event.preventDefault();

    const message =
      validatePriceRange(
        minimum,
        maximum
      );

    setError(message);

    if (!message) {
      onChange({
        minPrice: minimum,
        maxPrice: maximum,
      });
    }
  };

  return (
    <form
      className="pc-price-filter"
      onSubmit={handleApply}
    >
      <h3>Price Range</h3>

      {typeof priceRange?.min ===
        "number" &&
        typeof priceRange?.max ===
        "number" && (
        <p className="pc-price-hint">
          Available range:{" "}
          {
            formatCatalogPrice(
              priceRange.min
            )
          }
          {" – "}
          {
            formatCatalogPrice(
              priceRange.max
            )
          }
        </p>
      )}

      <div className="pc-price-inputs">
        <label>
          Min. (₹)

          <input
            type="number"
            min="0"
            max="1000000"
            step="0.01"
            value={minimum}
            placeholder="0"
            onChange={(event) =>
              setMinimum(
                event.target.value
              )
            }
          />
        </label>

        <label>
          Max. (₹)

          <input
            type="number"
            min="0"
            max="1000000"
            step="0.01"
            value={maximum}
            placeholder="Any"
            onChange={(event) =>
              setMaximum(
                event.target.value
              )
            }
          />
        </label>
      </div>

      {error && (
        <p
          className="pc-field-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        className="pc-outline-button"
      >
        Apply Price
      </button>
    </form>
  );
}


export default function CatalogFilters({
  params,
  categories = [],
  options = {},
  loading = false,
  error = "",
  onRetry,
  onChange,
  onClear,
}) {
  const category =
    params.get("category") || "";

  const subcategory =
    params.get("subcategory") || "";

  const activeCategory =
    categories.find(
      (item) =>
        item.slug === category
    );

  const minPrice =
    params.get("minPrice") || "";

  const maxPrice =
    params.get("maxPrice") || "";

  const dynamicFilters = [
    ["fabric", "Fabric", "fabrics"],
    ["occasion", "Occasion", "occasions"],
    ["brand", "Brand", "brands"],
    ["color", "Colour", "colors"],
    ["size", "Size", "sizes"],
  ];

  return (
    <section
      className="pc-filters"
      aria-label="Product filters"
    >
      <div className="pc-filter-heading">
        <h2>
          <SlidersHorizontal size={19} />
          Filters
        </h2>

        <button
          type="button"
          className="pc-text-button"
          onClick={onClear}
        >
          Clear All
        </button>
      </div>

      <div className="pc-filter-group">
        <label className="pc-filter-field">
          <span>Category</span>

          <select
            value={category}
            onChange={(event) =>
              onChange({
                category:
                  event.target.value,

                subcategory: "",
              })
            }
          >
            <option value="">
              All categories
            </option>

            {
              category &&
              !activeCategory && (
                <option value={category}>
                  {category}
                </option>
              )
            }

            {categories.map(
              (item) => (
                <option
                  key={item._id}
                  value={item.slug}
                >
                  {item.name}
                </option>
              )
            )}
          </select>
        </label>

        {category && (
          <label className="pc-filter-field">
            <span>Subcategory</span>

            <select
              value={subcategory}
              onChange={(event) =>
                onChange({
                  subcategory:
                    event.target.value,
                })
              }
            >
              <option value="">
                All subcategories
              </option>

              {
                subcategory &&
                !activeCategory
                  ?.subcategories
                  ?.some(
                    (item) =>
                      item.slug ===
                      subcategory
                  ) && (
                  <option
                    value={subcategory}
                  >
                    {subcategory}
                  </option>
                )
              }

              {(
                activeCategory
                  ?.subcategories || []
              ).map((item) => (
                <option
                  key={item._id}
                  value={item.slug}
                >
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="pc-filter-group">
        <PriceFilter
          key={`${minPrice}:${maxPrice}`}
          minPrice={minPrice}
          maxPrice={maxPrice}
          priceRange={
            options.priceRange
          }
          onChange={onChange}
        />
      </div>

      <div className="pc-filter-group">
        {loading && (
          <p
            className="pc-filter-status"
            role="status"
          >
            Loading filter options...
          </p>
        )}

        {error && (
          <div
            className="pc-filter-error"
            role="alert"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={onRetry}
              className="pc-outline-button"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        )}

        {dynamicFilters.map(
          ([key, label, optionKey]) => (
            <SelectFilter
              key={key}
              label={label}
              value={
                params.get(key) || ""
              }
              options={
                options[optionKey] || []
              }
              disabled={loading}
              onChange={(value) =>
                onChange({
                  [key]: value,
                })
              }
            />
          )
        )}
      </div>

      <div className="pc-filter-group">
        <h3>Availability</h3>

        <label className="pc-checkbox">
          <input
            type="checkbox"
            checked={
              params.get("inStock") ===
              "true"
            }
            onChange={(event) =>
              onChange({
                inStock:
                  event.target.checked
                    ? "true"
                    : "",
              })
            }
          />

          In-stock products only
        </label>

        <label className="pc-checkbox">
          <input
            type="checkbox"
            checked={
              params.get("featured") ===
              "true"
            }
            onChange={(event) =>
              onChange({
                featured:
                  event.target.checked
                    ? "true"
                    : "",
              })
            }
          />

          Featured products only
        </label>
      </div>
    </section>
  );
}
