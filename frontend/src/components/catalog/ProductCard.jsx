import {
  useState,
} from "react";

import {
  ImageOff,
  Star,
} from "lucide-react";

import {
  formatPriceRange,
} from "../../utils/catalogUtils";

function ProductImage({
  src,
  alt,
}) {
  const [failed, setFailed] =
    useState(false);

  if (!src || failed) {
    return (
      <div className="pc-image-placeholder">
        <ImageOff size={32} />

        <span>
          Image unavailable
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() =>
        setFailed(true)
      }
    />
  );
}

export default function ProductCard({
  product,
  onSelect,
}) {
  const summary =
    product.summary || {};

  const discount =
    Number(
      summary.maxDiscountPercentage
    ) || 0;

  const inStock =
    summary.isInStock === true;

  const ratingCount =
    Number(product.ratingCount) || 0;

  const rating =
    Number(product.ratingAverage) || 0;

  return (
    <article className="pc-product-card">
      <button
        type="button"
        className="pc-product-image"
        aria-label={`View ${product.name}`}
        onClick={() =>
          onSelect(product)
        }
      >
        <ProductImage
          key={
            product.primaryImage?.url ||
            "placeholder"
          }
          src={
            product.primaryImage?.url
          }
          alt={
            product.primaryImage?.alt ||
            product.name
          }
        />

        {discount > 0 && (
          <span className="pc-discount">
            Up to {discount}% OFF
          </span>
        )}

        {!inStock && (
          <span className="pc-stock-overlay">
            Out of stock
          </span>
        )}

        {product.isFeatured && (
          <span className="pc-featured">
            Featured
          </span>
        )}
      </button>

      <div className="pc-product-content">
        <div className="pc-product-category">
          {
            product.subcategory?.name ||
            product.category?.name ||
            "Collection"
          }
        </div>

        <button
          type="button"
          className="pc-product-name"
          onClick={() =>
            onSelect(product)
          }
        >
          {product.name}
        </button>

        {product.nameBn && (
          <p
            className="pc-product-bengali"
            lang="bn"
          >
            {product.nameBn}
          </p>
        )}

        {product.brand && (
          <p className="pc-product-brand">
            {product.brand}
          </p>
        )}

        <div className="pc-product-price">
          {formatPriceRange(summary)}
        </div>

        <div className="pc-product-meta">
          {ratingCount > 0 ? (
            <span
              className="pc-rating"
              aria-label={`${rating.toFixed(1)} out of 5, ${ratingCount} ratings`}
            >
              <Star
                size={14}
                fill="currentColor"
              />

              {rating.toFixed(1)}

              <small>
                ({ratingCount})
              </small>
            </span>
          ) : (
            <span className="pc-unrated">
              No ratings yet
            </span>
          )}

          {summary.variantCount > 1 && (
            <span className="pc-variant-count">
              {summary.variantCount} variants
            </span>
          )}
        </div>

        <div className="pc-product-bottom">
          <span
            className={
              inStock
                ? "pc-stock available"
                : "pc-stock unavailable"
            }
          >
            <span />

            {
              inStock
                ? "In stock"
                : "Out of stock"
            }
          </span>

          <button
            type="button"
            className="pc-view-product"
            onClick={() =>
              onSelect(product)
            }
          >
            View Product
          </button>
        </div>
      </div>
    </article>
  );
}
