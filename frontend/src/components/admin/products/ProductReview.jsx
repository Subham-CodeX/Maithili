import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  RefreshCw,
  CircleCheck,
  CircleX,
  ImageOff,
  X,
} from "lucide-react";

import {
  formatPrice,
  formatProductPrice,
  getAvailableStock,
  getStatusLabel,
} from "../../../utils/productUtils";

import {
  getProductImages,
} from "../../../utils/mediaValidation";

import ModerationHistory
  from "./ModerationHistory";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(
        "en-IN"
      )
    : "—";

function Detail({ label, value }) {
  return (
    <div className="am-detail">
      <span>{label}</span>

      <strong>
        {value ?? "—"}
      </strong>
    </div>
  );
}

function ImagePreview({
  image,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="am-dialog am-image-dialog"
      aria-label="Product image preview"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div className="am-dialog-content">
        <button
          type="button"
          className="am-icon-button"
          aria-label="Close image preview"
          onClick={onClose}
        >
          <X size={22} />
        </button>

        <img
          src={image.url}
          alt={image.alt || "Product image"}
        />
      </div>
    </dialog>
  );
}

export default function ProductReview({
  detail,
  busy,
  stale,
  revision,
  onBack,
  onRefresh,
  onDecision,
}) {
  const [preview, setPreview] =
    useState(null);

  const {
    product,
    variants = [],
    summary,
    canReview,
    expectedVersion,
  } = detail;

  const images = getProductImages(
    product.media || []
  );

  const seller = product.seller;

  const reviewEnabled =
    canReview &&
    product.status === "pending" &&
    Number.isSafeInteger(
      expectedVersion
    ) &&
    !busy &&
    !stale;

  return (
    <div className="am-review">
      <div className="am-review-toolbar">
        <button
          type="button"
          className="am-button am-outline"
          onClick={onBack}
          disabled={busy}
        >
          <ArrowLeft size={18} />
          Back to submissions
        </button>

        <button
          type="button"
          className="am-button am-outline"
          onClick={onRefresh}
          disabled={busy}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <header className="am-heading">
        <div>
          <span className="am-eyebrow">
            PRODUCT REVIEW
          </span>

          <h1>{product.name}</h1>

          {product.nameBn && (
            <p>{product.nameBn}</p>
          )}

          <p>
            Submitted:{" "}
            {formatDate(
              product.submittedAt
            )}
          </p>
        </div>

        <span
          className={
            `am-status am-status-${product.status}`
          }
        >
          {getStatusLabel(product.status)}
        </span>
      </header>

      {stale && (
        <div
          className="am-warning"
          role="alert"
        >
          The review information may be
          outdated. Refresh this product
          before making another decision.
        </div>
      )}

      {product.rejectionReason && (
        <div className="am-error">
          <strong>Rejection reason</strong>

          <p>{product.rejectionReason}</p>
        </div>
      )}

      <section className="am-card">
        <h2>Product Gallery</h2>

        <p className="am-muted">
          {images.length} product images
        </p>

        {!images.length ? (
          <div className="am-empty">
            <ImageOff size={32} />
            No product images available.
          </div>
        ) : (
          <div className="am-gallery">
            {images.map((image) => (
              <article
                key={image._id}
                className="am-gallery-card"
              >
                <button
                  type="button"
                  className="am-gallery-image"
                  onClick={() =>
                    setPreview(image)
                  }
                  aria-label={
                    `Preview image ${
                      image.displayOrder + 1
                    }`
                  }
                >
                  <img
                    src={image.url}
                    alt={
                      image.alt ||
                      product.name
                    }
                    loading="lazy"
                  />

                  {image.isPrimary && (
                    <span className="am-primary-image">
                      Primary
                    </span>
                  )}
                </button>

                <div className="am-image-meta">
                  <strong>
                    Image{" "}
                    {image.displayOrder + 1}
                  </strong>

                  <small>
                    {image.width} ×{" "}
                    {image.height}
                  </small>

                  <small>
                    {image.format?.toUpperCase()}
                    {" · "}
                    {Math.round(
                      (image.bytes || 0) /
                        1024
                    )}{" "}
                    KB
                  </small>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="am-detail-grid">
        <section className="am-card">
          <h2>Seller Information</h2>

          <Detail
            label="Seller"
            value={seller?.name}
          />

          <Detail
            label="Email"
            value={seller?.email}
          />

          <Detail
            label="Account status"
            value={seller?.accountStatus}
          />

          <Detail
            label="Email verified"
            value={
              seller?.isEmailVerified
                ? "Yes"
                : "No"
            }
          />

          <Detail
            label="Seller ID"
            value={seller?._id}
          />
        </section>

        <section className="am-card">
          <h2>Product Classification</h2>

          <Detail
            label="Category"
            value={product.category?.name}
          />

          <Detail
            label="Category status"
            value={
              product.category?.isActive
                ? "Active"
                : "Inactive / unavailable"
            }
          />

          <Detail
            label="Subcategory"
            value={
              product.subcategory?.name
            }
          />

          <Detail
            label="Subcategory status"
            value={
              product.subcategory?.isActive
                ? "Active"
                : "Inactive / unavailable"
            }
          />

          <Detail
            label="Brand"
            value={product.brand || "—"}
          />
        </section>
      </div>

      <section className="am-card">
        <h2>Product Information</h2>

        <div className="am-detail-grid">
          <Detail
            label="Fabric"
            value={product.fabric}
          />

          <Detail
            label="Occasion"
            value={product.occasion}
          />

          <Detail
            label="Condition"
            value={product.condition}
          />

          <Detail
            label="Country of origin"
            value={product.countryOfOrigin}
          />

          <Detail
            label="Product active"
            value={
              product.isActive
                ? "Yes"
                : "No"
            }
          />

          <Detail
            label="Return policy"
            value={
              product.returnPolicy
                ?.isReturnable
                ? `${product.returnPolicy.returnDays} days`
                : "Not returnable"
            }
          />
        </div>

        <h3>Short description</h3>

        <p className="am-description">
          {product.shortDescription ||
            "Not provided"}
        </p>

        <h3>Full description</h3>

        <p className="am-description">
          {product.description ||
            "Not provided"}
        </p>

        <h3>Care instructions</h3>

        <p className="am-description">
          {product.careInstructions ||
            "Not provided"}
        </p>

        <h3>Specifications</h3>

        {(product.specifications || [])
          .map((item, index) => (
            <Detail
              key={`${item.name}-${index}`}
              label={item.name}
              value={item.value}
            />
          ))}

        {!product.specifications?.length && (
          <p className="am-muted">
            No specifications provided.
          </p>
        )}

        <h3>Tags</h3>

        <div className="am-tags">
          {(product.tags || []).map(
            (tag) => (
              <span key={tag}>
                {tag}
              </span>
            )
          )}

          {!product.tags?.length && (
            <span>No tags</span>
          )}
        </div>
      </section>

      <section className="am-card">
        <h2>Pricing & Inventory</h2>

        <div className="am-detail-grid">
          <Detail
            label="Price range"
            value={formatProductPrice(
              summary
            )}
          />

          <Detail
            label="Active variants"
            value={
              summary?.variantCount ?? 0
            }
          />

          <Detail
            label="Total active stock"
            value={
              summary?.totalStock ?? 0
            }
          />

          <Detail
            label="Available stock"
            value={
              summary?.availableStock ?? 0
            }
          />
        </div>

        <div className="am-variants">
          {variants.map((variant) => (
            <article
              key={variant._id}
              className="am-variant"
            >
              <div className="am-variant-top">
                <div className="am-variant-image">
                  {variant.image?.url ? (
                    <button
                      type="button"
                      aria-label={
                        `Preview ${
                          variant.sku ||
                          variant.color?.name ||
                          "variant image"
                        }`
                      }
                      onClick={() =>
                        setPreview(
                          variant.image
                        )
                      }
                    >
                      <img
                        src={variant.image.url}
                        alt={
                          variant.sku ||
                          variant.color?.name ||
                          "Product variant"
                        }
                      />
                    </button>
                  ) : (
                    <ImageOff size={24} />
                  )}
                </div>

                <div>
                  <strong>
                    {variant.sku || "No SKU provided"}
                  </strong>

                  <p>
                    {variant.color?.name}
                    {" · "}
                    {variant.size}
                  </p>

                  {variant.isDefault && (
                    <small>
                      Default variant
                    </small>
                  )}
                </div>

                <span
                  className={
                    `am-status am-status-${
                      variant.isActive
                        ? "approved"
                        : "rejected"
                    }`
                  }
                >
                  {variant.isActive
                    ? "Active"
                    : "Inactive"}
                </span>
              </div>

              <div className="am-detail-grid">
                <Detail
                  label="MRP"
                  value={formatPrice(
                    variant.mrp
                  )}
                />

                <Detail
                  label="Selling price"
                  value={formatPrice(
                    variant.sellingPrice
                  )}
                />

                <Detail
                  label="Total stock"
                  value={variant.stock}
                />

                <Detail
                  label="Reserved stock"
                  value={
                    variant.reservedStock
                  }
                />

                <Detail
                  label="Available"
                  value={getAvailableStock(
                    variant
                  )}
                />

                <Detail
                  label="Design"
                  value={variant.design}
                />

                <Detail
                  label="Weight"
                  value={
                    `${variant.weightGrams || 0} g`
                  }
                />

                <Detail
                  label="Low stock threshold"
                  value={
                    variant.lowStockThreshold
                  }
                />
              </div>

              {(variant.attributes || [])
                .map((attribute, index) => (
                  <Detail
                    key={`${attribute.name}-${index}`}
                    label={attribute.name}
                    value={attribute.value}
                  />
                ))}
            </article>
          ))}

          {!variants.length && (
            <div className="am-empty">
              No variants available.
            </div>
          )}
        </div>
      </section>

      <section className="am-card">
        <h2>Current Moderation Status</h2>

        <Detail
          label="Reviewed by"
          value={product.reviewedBy?.name}
        />

        <Detail
          label="Reviewed at"
          value={formatDate(
            product.reviewedAt
          )}
        />

        <Detail
          label="Published at"
          value={formatDate(
            product.publishedAt
          )}
        />

        <Detail
          label="Review version"
          value={expectedVersion}
        />
      </section>

      <ModerationHistory
        key={`${product._id}-${revision}`}
        productId={product._id}
      />

      {canReview ? (
        <footer className="am-review-actions">
          <div>
            <strong>Moderation Decision</strong>

            <p>
              Verify the product details
              before making a decision.
            </p>
          </div>

          <div className="am-action-buttons">
            <button
              type="button"
              className="am-button am-danger"
              disabled={!reviewEnabled}
              onClick={() =>
                onDecision("reject")
              }
            >
              <CircleX size={19} />
              Reject
            </button>

            <button
              type="button"
              className="am-button am-primary"
              disabled={!reviewEnabled}
              onClick={() =>
                onDecision("approve")
              }
            >
              <CircleCheck size={19} />
              Approve
            </button>
          </div>
        </footer>
      ) : (
        <div className="am-info">
          This product is not awaiting
          moderation. Review actions are
          disabled.
        </div>
      )}

      {preview && (
        <ImagePreview
          image={preview}
          onClose={() =>
            setPreview(null)
          }
        />
      )}
    </div>
  );
}
