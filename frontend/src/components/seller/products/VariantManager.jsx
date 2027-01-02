import { useState } from "react";

import {
  Plus,
  Pencil,
  Trash2,
  Star,
  Save,
  Package,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  createSellerVariant,
  updateSellerVariant,
  deleteSellerVariant,
  getProductError,
} from "../../../services/sellerProductService";

import {
  canEditProduct,
  formatPrice,
  paiseToRupees,
  rupeesToPaise,
  calculateDiscount,
  getAvailableStock,
  getStockStatus,
} from "../../../utils/productUtils";

const initialVariant = (variant) => ({
  sku: variant?.sku || "",
  colorName: variant?.color?.name || "",
  colorHex: variant?.color?.hex || "",
  size: variant?.size || "Free Size",
  design: variant?.design || "",

  mrp: paiseToRupees(variant?.mrp),

  sellingPrice: paiseToRupees(
    variant?.sellingPrice
  ),

  stock: variant?.stock ?? 0,

  lowStockThreshold:
    variant?.lowStockThreshold ?? 5,

  weightGrams:
    variant?.weightGrams ?? 0,

  isActive: variant?.isActive ?? true,

  isDefault: variant?.isDefault ?? false,
});

export default function VariantManager({
  product,
  variants = [],
  onRefresh,
  onBack,
  onNext,
  disabled = false,
}) {
  const [editorOpen, setEditorOpen] =
    useState(false);

  const [editing, setEditing] =
    useState(null);

  const [form, setForm] = useState(
    () => initialVariant(null)
  );

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const editable = canEditProduct(product);

  const locked = busy || disabled;

  const setField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openEditor = (variant = null) => {
    setEditing(variant);

    setForm({
      ...initialVariant(variant),

      isDefault: variant
        ? variant.isDefault
        : variants.length === 0,
    });

    setError("");
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditing(null);
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (locked || !editable) return;

    setError("");
    setBusy(true);

    try {
      const mrp = rupeesToPaise(form.mrp);

      const sellingPrice = rupeesToPaise(
        form.sellingPrice
      );

      if (sellingPrice > mrp) {
        throw new Error(
          "Selling price cannot exceed MRP."
        );
      }

      const stock = Number(form.stock);

      const lowStockThreshold = Number(
        form.lowStockThreshold
      );

      const weightGrams = Number(
        form.weightGrams
      );

      for (const value of [
        stock,
        lowStockThreshold,
        weightGrams,
      ]) {
        if (
          !Number.isSafeInteger(value) ||
          value < 0
        ) {
          throw new Error(
            "Inventory and weight must be non-negative integers."
          );
        }
      }

      if (
        stock < (editing?.reservedStock || 0)
      ) {
        throw new Error(
          "Stock cannot be below reserved stock."
        );
      }

      if (
        form.isDefault &&
        !form.isActive
      ) {
        throw new Error(
          "Default variant must be active."
        );
      }

      const sku =
        form.sku.trim().toUpperCase();

      if (
        sku &&
        !/^[A-Z0-9_-]{3,80}$/.test(sku)
      ) {
        throw new Error(
          "SKU must contain 3 to 80 letters, numbers, underscores or hyphens."
        );
      }

      const payload = {
        sku,

        color: {
          name: form.colorName.trim(),
          hex: form.colorHex.trim(),
        },

        size: form.size.trim(),

        design: form.design.trim(),

        mrp,
        sellingPrice,
        stock,
        lowStockThreshold,
        weightGrams,

        isActive: form.isActive,

        isDefault: form.isDefault,
      };

      if (editing) {
        await updateSellerVariant(
          product._id,
          editing._id,
          payload
        );
      } else {
        await createSellerVariant(
          product._id,
          payload
        );
      }

      toast.success(
        editing
          ? "Variant updated"
          : "Variant created"
      );

      closeEditor();

      await onRefresh();
    } catch (err) {
      setError(getProductError(err));
    } finally {
      setBusy(false);
    }
  };

  const makeDefault = async (variant) => {
    if (locked || !editable) return;

    setBusy(true);

    try {
      await updateSellerVariant(
        product._id,
        variant._id,
        { isDefault: true }
      );

      toast.success("Default variant updated");

      await onRefresh();
    } catch (err) {
      toast.error(getProductError(err));
    } finally {
      setBusy(false);
    }
  };

  const removeVariant = async (variant) => {
    if (locked || !editable) return;

    const confirmed = window.confirm(
      `Delete variant ${
        variant.sku ||
        variant.color?.name ||
        variant._id
      }?`
    );

    if (!confirmed) return;

    setBusy(true);

    try {
      await deleteSellerVariant(
        product._id,
        variant._id
      );

      toast.success("Variant deleted");

      await onRefresh();
    } catch (err) {
      toast.error(getProductError(err));
    } finally {
      setBusy(false);
    }
  };

  const discount = calculateDiscount(
    Number(form.mrp),
    Number(form.sellingPrice)
  );

  return (
    <div className="sp-variants">
      <div className="sp-section-heading">
        <div>
          <h3>Product Variants</h3>

          <p>
            Manage colours, sizes, pricing
            and inventory.
          </p>
        </div>

        {editable && !editorOpen && (
          <button
            type="button"
            className="sp-button primary"
            disabled={locked}
            onClick={() => openEditor()}
          >
            <Plus size={17} />
            Add Variant
          </button>
        )}
      </div>

      {!variants.length && !editorOpen && (
        <div className="sp-empty">
          <Package size={42} />

          <h3>No variants yet</h3>

          <p>
            Add at least one active variant
            before submitting this product.
          </p>
        </div>
      )}

      <div className="sp-variant-list">
        {variants.map((variant) => (
          <article
            key={variant._id}
            className="sp-variant-card"
          >
            <div className="sp-variant-heading">
              <div
                className="sp-color-swatch"
                style={{
                  background:
                    /^#[0-9a-f]{6}$/i.test(
                      variant.color?.hex || ""
                    )
                      ? variant.color.hex
                      : "#eee4d2",
                }}
              />

              <div className="sp-grow">
                <h4>
                  {variant.color?.name ||
                    "Standard Variant"}
                </h4>

                <small>
                  {variant.sku || "No SKU"} · {variant.size}
                </small>
              </div>

              {variant.isDefault && (
                <span className="sp-status approved">
                  Default
                </span>
              )}

              <span
                className={`sp-status ${
                  variant.isActive
                    ? "approved"
                    : "archived"
                }`}
              >
                {variant.isActive
                  ? "Active"
                  : "Inactive"}
              </span>
            </div>

            <div className="sp-variant-metrics">
              <div>
                <small>MRP</small>
                <strong>
                  {formatPrice(variant.mrp)}
                </strong>
              </div>

              <div>
                <small>Selling Price</small>
                <strong>
                  {formatPrice(
                    variant.sellingPrice
                  )}
                </strong>
              </div>

              <div>
                <small>Total Stock</small>
                <strong>{variant.stock}</strong>
              </div>

              <div>
                <small>Reserved</small>
                <strong>
                  {variant.reservedStock || 0}
                </strong>
              </div>

              <div>
                <small>Available</small>
                <strong>
                  {getAvailableStock(variant)}
                </strong>
              </div>

              <div>
                <small>Stock Status</small>
                <strong>
                  {getStockStatus(variant)}
                </strong>
              </div>
            </div>

            {editable && (
              <div className="sp-actions">
                <button
                  type="button"
                  className="sp-button secondary"
                  disabled={locked || editorOpen}
                  onClick={() =>
                    openEditor(variant)
                  }
                >
                  <Pencil size={15} />
                  Edit
                </button>

                {!variant.isDefault &&
                  variant.isActive && (
                    <button
                      type="button"
                      className="sp-button secondary"
                      disabled={
                        locked || editorOpen
                      }
                      onClick={() =>
                        makeDefault(variant)
                      }
                    >
                      <Star size={15} />
                      Set Default
                    </button>
                  )}

                {product.status === "draft" &&
                  !product.submittedAt &&
                  !variant.reservedStock &&
                  !variant.image?.url && (
                    <button
                      type="button"
                      className="sp-button danger"
                      disabled={
                        locked || editorOpen
                      }
                      onClick={() =>
                        removeVariant(variant)
                      }
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  )}
              </div>
            )}
          </article>
        ))}
      </div>

      {editorOpen && (
        <form
          className="sp-form sp-variant-editor"
          onSubmit={handleSave}
        >
          <h3>
            {editing
              ? "Edit Variant"
              : "Add New Variant"}
          </h3>

          {error && (
            <div
              className="sp-error"
              role="alert"
            >
              {error}
            </div>
          )}

          <fieldset disabled={locked}>
            <div className="sp-form-grid">
              <label>
                SKU (Optional)

                <input
                  maxLength={80}
                  value={form.sku}
                  placeholder="Enter SKU if available(MTH-BAN-001-MR)"
                  onChange={(e) =>
                    setField(
                      "sku",
                      e.target.value
                    )
                  }
                />

                <small>
                  Leave blank if this product
                  does not have an SKU.
                </small>
              </label>

              <label>
                Colour Name

                <input
                  maxLength={80}
                  value={form.colorName}
                  onChange={(e) =>
                    setField(
                      "colorName",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Colour Hex

                <div className="sp-color-input">
                  <input
                    type="color"
                    aria-label="Choose colour"
                    value={
                      /^#[0-9a-f]{6}$/i.test(
                        form.colorHex
                      )
                        ? form.colorHex
                        : "#650F28"
                    }
                    onChange={(e) =>
                      setField(
                        "colorHex",
                        e.target.value
                      )
                    }
                  />

                  <input
                    pattern="#[0-9A-Fa-f]{6}"
                    value={form.colorHex}
                    placeholder="#650F28"
                    onChange={(e) =>
                      setField(
                        "colorHex",
                        e.target.value
                      )
                    }
                  />
                </div>
              </label>

              <label>
                Size *

                <input
                  required
                  maxLength={50}
                  value={form.size}
                  onChange={(e) =>
                    setField(
                      "size",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Design

                <input
                  maxLength={100}
                  value={form.design}
                  onChange={(e) =>
                    setField(
                      "design",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                MRP (₹) *

                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.mrp}
                  onChange={(e) =>
                    setField(
                      "mrp",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Selling Price (₹) *

                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(e) =>
                    setField(
                      "sellingPrice",
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                Discount

                <input
                  readOnly
                  value={`${discount}%`}
                />
              </label>

              {[
                ["stock", "Total Stock"],
                [
                  "lowStockThreshold",
                  "Low Stock Threshold",
                ],
                ["weightGrams", "Weight (Grams)"],
              ].map(([field, label]) => (
                <label key={field}>
                  {label}

                  <input
                    required
                    type="number"
                    min={
                      field === "stock"
                        ? editing?.reservedStock || 0
                        : 0
                    }
                    step={1}
                    value={form[field]}
                    onChange={(e) =>
                      setField(
                        field,
                        e.target.value
                      )
                    }
                  />
                </label>
              ))}

              <label>
                Reserved Stock

                <input
                  readOnly
                  value={
                    editing?.reservedStock || 0
                  }
                />
              </label>
            </div>

            <label className="sp-checkbox">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setField(
                    "isActive",
                    e.target.checked
                  )
                }
              />

              Active variant
            </label>

            <label className="sp-checkbox">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) =>
                  setField(
                    "isDefault",
                    e.target.checked
                  )
                }
              />

              Default variant
            </label>
          </fieldset>

          <div className="sp-form-footer">
            <button
              type="button"
              className="sp-button secondary"
              disabled={locked}
              onClick={closeEditor}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="sp-button primary"
              disabled={locked}
            >
              <Save size={16} />

              {busy
                ? "Saving..."
                : "Save Variant"}
            </button>
          </div>
        </form>
      )}

      <div className="sp-form-footer">
        <button
          type="button"
          className="sp-button secondary"
          disabled={locked || editorOpen}
          onClick={onBack}
        >
          Back to Details
        </button>

        <button
          type="button"
          className="sp-button primary"
          disabled={locked || editorOpen}
          onClick={onNext}
        >
          Continue to Product Media
        </button>
      </div>
    </div>
  );
}