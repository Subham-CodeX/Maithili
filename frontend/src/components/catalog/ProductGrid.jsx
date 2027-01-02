import {
  AlertCircle,
  SearchX,
  RefreshCw,
} from "lucide-react";

import ProductCard from "./ProductCard";

import ProductCardSkeleton
  from "./ProductCardSkeleton";

export default function ProductGrid({
  products = [],
  loading = false,
  error = "",
  onRetry,
  onClear,
  onSelect,
}) {
  if (loading) {
    return (
      <section
        aria-label="Loading products"
        aria-busy="true"
      >
        <p
          className="pc-sr-only"
          role="status"
        >
          Loading products...
        </p>

        <div className="pc-product-grid">
          {Array.from(
            { length: 8 },
            (_, index) => (
              <ProductCardSkeleton
                key={index}
              />
            )
          )}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div
        className="pc-empty-state"
        role="alert"
      >
        <AlertCircle size={42} />

        <h2>
          Unable to load products
        </h2>

        <p>{error}</p>

        <button
          type="button"
          className="pc-primary-button"
          onClick={onRetry}
        >
          <RefreshCw size={17} />
          Try Again
        </button>
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="pc-empty-state">
        <SearchX size={46} />

        <h2>No products found</h2>

        <p>
          Try a different search or
          adjust your filters to
          discover more products.
        </p>

        <button
          type="button"
          className="pc-primary-button"
          onClick={onClear}
        >
          Browse All Products
        </button>
      </div>
    );
  }

  return (
    <div className="pc-product-grid">
      {products.map((product) => (
        <ProductCard
          key={product._id}
          product={product}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
