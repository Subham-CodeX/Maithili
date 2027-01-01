import { useState } from "react";

import {
  Plus,
  Trash2,
  Save,
} from "lucide-react";

import {
  getEntityId,
} from "../../../utils/productUtils";

const createInitialForm = (product) => ({
  name: product?.name || "",
  nameBn: product?.nameBn || "",
  category: getEntityId(product?.category),
  subcategory: getEntityId(
    product?.subcategory
  ),
  brand: product?.brand || "",
  shortDescription:
    product?.shortDescription || "",
  description: product?.description || "",
  fabric: product?.fabric || "",
  occasion: product?.occasion || "",
  careInstructions:
    product?.careInstructions || "",
  countryOfOrigin:
    product?.countryOfOrigin || "India",

  specifications:
    product?.specifications?.map(
      ({ name, value }) => ({ name, value })
    ) || [],

  tags: product?.tags?.join(", ") || "",

  isReturnable:
    product?.returnPolicy?.isReturnable ??
    true,

  returnDays:
    product?.returnPolicy?.returnDays || 7,
});

export default function ProductForm({
  product,
  catalog,
  readOnly = false,
  saving,
  onSave,
  onCancel,
}) {
  const [form, setForm] = useState(
    () => createInitialForm(product)
  );

  const [error, setError] = useState("");

  const categories = catalog?.categories || [];

  const subcategories = (
    catalog?.subcategories || []
  ).filter(
    (item) =>
      getEntityId(item.category) ===
      form.category
  );

  const setField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const changeCategory = (value) => {
    setForm((previous) => ({
      ...previous,
      category: value,
      subcategory: "",
    }));
  };

  const addSpecification = () => {
    setForm((previous) => ({
      ...previous,
      specifications: [
        ...previous.specifications,
        { name: "", value: "" },
      ],
    }));
  };

  const updateSpecification = (
    index,
    field,
    value
  ) => {
    setForm((previous) => ({
      ...previous,

      specifications:
        previous.specifications.map(
          (item, currentIndex) =>
            currentIndex === index
              ? { ...item, [field]: value }
              : item
        ),
    }));
  };

  const removeSpecification = (index) => {
    setForm((previous) => ({
      ...previous,

      specifications:
        previous.specifications.filter(
          (_, currentIndex) =>
            currentIndex !== index
        ),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || readOnly) return;

    setError("");

    if (form.name.trim().length < 3) {
      setError(
        "Product name must contain at least 3 characters."
      );
      return;
    }

    if (form.description.trim().length < 10) {
      setError(
        "Description must contain at least 10 characters."
      );
      return;
    }

    if (
      !categories.some(
        (item) => item._id === form.category
      ) ||
      !subcategories.some(
        (item) => item._id === form.subcategory
      )
    ) {
      setError(
        "Select an active category and subcategory."
      );
      return;
    }

    const tags = [
      ...new Set(
        form.tags
          .split(",")
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean)
      ),
    ];

    if (tags.length > 15) {
      setError("Maximum 15 tags allowed.");
      return;
    }

    if (
      form.specifications.some(
        (item) =>
          !item.name.trim() ||
          !item.value.trim()
      )
    ) {
      setError(
        "Complete or remove empty specifications."
      );
      return;
    }

    const {
      isReturnable,
      returnDays,
      ...fields
    } = form;

    const payload = {
      ...fields,

      tags,

      specifications:
        form.specifications.map((item) => ({
          name: item.name.trim(),
          value: item.value.trim(),
        })),

      returnPolicy: {
        isReturnable,

        returnDays: isReturnable
          ? Number(returnDays)
          : 0,
      },
    };

    try {
      await onSave(payload);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save product."
      );
    }
  };

  return (
    <form
      className="sp-form"
      onSubmit={handleSubmit}
    >
      {error && (
        <div role="alert" className="sp-error">
          {error}
        </div>
      )}

      <fieldset disabled={saving || readOnly}>
        <section className="sp-form-section">
          <h3>Basic Information</h3>

          <div className="sp-form-grid">
            <label>
              Product Name *

              <input
                required
                minLength={3}
                maxLength={150}
                value={form.name}
                onChange={(e) =>
                  setField("name", e.target.value)
                }
                placeholder="Royal Banarasi Silk Saree"
              />
            </label>

            <label>
              Bengali Product Name

              <input
                maxLength={150}
                value={form.nameBn}
                onChange={(e) =>
                  setField("nameBn", e.target.value)
                }
                placeholder="বেনারসি সিল্ক শাড়ি"
              />
            </label>

            <label>
              Category *

              <select
                required
                value={form.category}
                onChange={(e) =>
                  changeCategory(e.target.value)
                }
              >
                <option value="">
                  Select category
                </option>

                {form.category &&
                  !categories.some(
                    (item) =>
                      item._id === form.category
                  ) && (
                    <option
                      value={form.category}
                      disabled
                    >
                      Current category (unavailable)
                    </option>
                  )}

                {categories.map((item) => (
                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.name}
                    {item.nameBn
                      ? ` — ${item.nameBn}`
                      : ""}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subcategory *

              <select
                required
                disabled={!form.category}
                value={form.subcategory}
                onChange={(e) =>
                  setField(
                    "subcategory",
                    e.target.value
                  )
                }
              >
                <option value="">
                  Select subcategory
                </option>

                {form.subcategory &&
                  !subcategories.some(
                    (item) =>
                      item._id === form.subcategory
                  ) && (
                    <option
                      value={form.subcategory}
                      disabled
                    >
                      Current subcategory (unavailable)
                    </option>
                  )}

                {subcategories.map((item) => (
                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            {[
              ["brand", "Brand", 100],
              ["fabric", "Fabric", 100],
              ["occasion", "Occasion", 100],
              [
                "countryOfOrigin",
                "Country of Origin",
                100,
              ],
            ].map(([field, label, max]) => (
              <label key={field}>
                {label}

                <input
                  maxLength={max}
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
          </div>
        </section>

        <section className="sp-form-section">
          <h3>Description</h3>

          <label>
            Short Description

            <textarea
              rows={3}
              maxLength={300}
              value={form.shortDescription}
              onChange={(e) =>
                setField(
                  "shortDescription",
                  e.target.value
                )
              }
            />
          </label>

          <label>
            Product Description *

            <textarea
              required
              rows={6}
              minLength={10}
              value={form.description}
              onChange={(e) =>
                setField(
                  "description",
                  e.target.value
                )
              }
            />
          </label>

          <label>
            Care Instructions

            <textarea
              rows={3}
              maxLength={500}
              value={form.careInstructions}
              onChange={(e) =>
                setField(
                  "careInstructions",
                  e.target.value
                )
              }
            />
          </label>
        </section>

        <section className="sp-form-section">
          <h3>Product Specifications</h3>

          {form.specifications.map(
            (item, index) => (
              <div
                className="sp-spec-row"
                key={index}
              >
                <input
                  required
                  maxLength={80}
                  aria-label="Specification name"
                  placeholder="Saree Length"
                  value={item.name}
                  onChange={(e) =>
                    updateSpecification(
                      index,
                      "name",
                      e.target.value
                    )
                  }
                />

                <input
                  required
                  maxLength={200}
                  aria-label="Specification value"
                  placeholder="5.5 metres"
                  value={item.value}
                  onChange={(e) =>
                    updateSpecification(
                      index,
                      "value",
                      e.target.value
                    )
                  }
                />

                {!readOnly && (
                  <button
                    type="button"
                    className="sp-icon-button danger"
                    aria-label="Remove specification"
                    onClick={() =>
                      removeSpecification(index)
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            )
          )}

          {!readOnly && (
            <button
              type="button"
              className="sp-button secondary"
              onClick={addSpecification}
            >
              <Plus size={16} />
              Add Specification
            </button>
          )}

          <label>
            Search Tags

            <input
              value={form.tags}
              onChange={(e) =>
                setField("tags", e.target.value)
              }
              placeholder="saree, silk, wedding"
            />

            <small>
              Separate tags using commas.
              Maximum 15 tags.
            </small>
          </label>
        </section>

        <section className="sp-form-section">
          <h3>Return Policy</h3>

          <label className="sp-checkbox">
            <input
              type="checkbox"
              checked={form.isReturnable}
              onChange={(e) =>
                setField(
                  "isReturnable",
                  e.target.checked
                )
              }
            />

            Product is returnable
          </label>

          {form.isReturnable && (
            <label>
              Return Period (Days)

              <input
                type="number"
                required
                min={1}
                max={30}
                step={1}
                value={form.returnDays}
                onChange={(e) =>
                  setField(
                    "returnDays",
                    e.target.value
                  )
                }
              />
            </label>
          )}
        </section>
      </fieldset>

      <div className="sp-form-footer">
        <button
          type="button"
          className="sp-button secondary"
          disabled={saving}
          onClick={onCancel}
        >
          {readOnly ? "Back" : "Cancel"}
        </button>

        {!readOnly && (
          <button
            type="submit"
            className="sp-button primary"
            disabled={saving}
          >
            <Save size={17} />

            {saving
              ? "Saving..."
              : product
                ? "Save Changes"
                : "Save Draft & Continue"}
          </button>
        )}
      </div>
    </form>
  );
}