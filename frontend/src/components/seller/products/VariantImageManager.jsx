import {
  useRef,
} from "react";

import {
  ImagePlus,
  Trash2,
  ImageOff,
  ZoomIn,
} from "lucide-react";

import {
  IMAGE_ACCEPT,
} from "../../../utils/mediaValidation";

function VariantImageCard({
  variant,
  disabled,
  onUpload,
  onDelete,
  onPreview,
}) {
  const inputRef = useRef(null);

  const image = variant.image;

  const hasImage =
    Boolean(image?.url);

  return (
    <article className="pm-variant-card">
      <div className="pm-variant-image">
        {hasImage ? (
          <img
            src={image.url}
            alt={
              variant.sku ||
              variant.color?.name ||
              "Product variant"
              
            }
            loading="lazy"
          />
        ) : (
          <ImageOff size={30} />
        )}
      </div>

      <div className="pm-variant-info">
        <div className="pm-variant-title">
          {variant.color?.hex && (
            <span
              className="pm-color-swatch"
              style={{
                backgroundColor:
                  variant.color.hex,
              }}
            />
          )}

          <strong>
            {variant.color?.name ||
              "Variant"}
          </strong>

          {variant.isDefault && (
            <span className="pm-small-badge">
              Default
            </span>
          )}
        </div>

        <small>
          SKU: {variant.sku || "Not provided"}
        </small>

        <small>
          Size: {variant.size || "Free Size"}
        </small>

        <small>
          {variant.isActive
            ? "Active variant"
            : "Inactive variant"}
        </small>

        {!hasImage && (
          <small>
            No dedicated image
          </small>
        )}
      </div>

      <div className="pm-variant-actions">
        {hasImage && (
          <button
            type="button"
            className="pm-icon-button"
            aria-label="Preview variant image"
            onClick={() =>
              onPreview(image)
            }
          >
            <ZoomIn size={18} />
          </button>
        )}

        {!disabled && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              hidden
              onChange={(event) => {
                const file =
                  event.target.files?.[0];

                event.target.value = "";

                if (file) {
                  void onUpload(
                    variant._id,
                    file
                  );
                }
              }}
            />

            <button
              type="button"
              className="sp-button secondary"
              onClick={() =>
                inputRef.current?.click()
              }
            >
              <ImagePlus size={16} />

              {hasImage
                ? "Replace"
                : "Upload"}
            </button>

            {hasImage && (
              <button
                type="button"
                className="pm-icon-button danger"
                aria-label="Delete variant image"
                onClick={() =>
                  onDelete(variant._id)
                }
              >
                <Trash2 size={18} />
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}

export default function VariantImageManager({
  variants,
  disabled,
  onUpload,
  onDelete,
  onPreview,
}) {
  return (
    <section className="pm-section">
      <div className="pm-section-heading">
        <div>
          <h2>Variant Images</h2>

          <p>
            Add a dedicated photograph for
            each product color or design.
          </p>
        </div>

        <span className="pm-count">
          {
            variants.filter(
              (variant) =>
                variant.image?.url
            ).length
          }
          /{variants.length}
        </span>
      </div>

      {variants.length === 0 ? (
        <div className="pm-empty">
          <ImageOff size={35} />

          <p>
            Create product variants before
            adding variant-specific images.
          </p>
        </div>
      ) : (
        <div className="pm-variant-list">
          {variants.map((variant) => (
            <VariantImageCard
              key={variant._id}
              variant={variant}
              disabled={disabled}
              onUpload={onUpload}
              onDelete={onDelete}
              onPreview={onPreview}
            />
          ))}
        </div>
      )}

      <div className="pm-information">
        Variant images are optional and do
        not count toward the eight-image
        product gallery limit.
      </div>
    </section>
  );
}
