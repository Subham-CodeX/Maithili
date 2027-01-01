import { useRef, useState } from "react";

import {
  X,
  Save,
  LoaderCircle,
} from "lucide-react";

export default function CategoryForm({
  type,
  item,
  categories,
  initialCategory = "",
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const isSubcategory =
    type === "subcategory";

  const isEditing = Boolean(item);

  const resource = isSubcategory
    ? "Subcategory"
    : "Category";

  const dialogRef = useRef(null);

  const [form, setForm] = useState(() => ({
    name: item?.name || "",

    nameBn: item?.nameBn || "",

    slug: item?.slug || "",

    description: item?.description || "",

    imageUrl: item?.image?.url || "",

    displayOrder:
      item?.displayOrder ?? 0,

    isActive:
      item?.isActive ?? true,

    isFeatured:
      item?.isFeatured ?? false,

    category:
      item?.category?._id ||
      item?.category ||
      initialCategory ||
      "",
  }));

  const change = (event) => {
    const {
      name,
      value,
      type: inputType,
      checked,
    } = event.target;

    setForm((previous) => ({
      ...previous,

      [name]:
        inputType === "checkbox"
          ? checked
          : value,
    }));
  };

  const submit = (event) => {
    event.preventDefault();

    const data = {
      name: form.name.trim(),

      nameBn: form.nameBn.trim(),

      description:
        form.description.trim(),

      image: {
        url: form.imageUrl.trim(),

        publicId:
          form.imageUrl.trim() ===
          (item?.image?.url || "")
            ? item?.image?.publicId || ""
            : "",
      },

      displayOrder:
        Number(form.displayOrder),

      isActive: form.isActive,

      isFeatured: form.isFeatured,
    };

    if (form.slug.trim()) {
      data.slug = form.slug.trim();
    }

    if (
      isSubcategory &&
      !isEditing
    ) {
      data.category = form.category;
    }

    onSubmit(data);
  };

  return (
    <div className="catalog-form-panel">

      <div
        ref={dialogRef}
        className="catalog-form-card"
        aria-labelledby="catalog-form-title"
      >

        <div className="catalog-form-header">

          <div>
            <h2 id="catalog-form-title">
              {isEditing ? "Edit" : "Add New"}{" "}
              {resource}
            </h2>

            <p>
              Manage Maithili's product collections.
            </p>
          </div>

          <button
            type="button"
            className="catalog-icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close form"
          >
            <X size={21} />
          </button>

        </div>

        <form
          className="catalog-form"
          onSubmit={submit}
        >

          {error && (
            <div
              className="catalog-error"
              role="alert"
            >
              {error}
            </div>
          )}

          {isSubcategory && (
            <label>
              Parent category *

              <select
                name="category"
                value={form.category}
                onChange={change}
                required
                disabled={isEditing || saving}
              >

                <option value="">
                  Select category
                </option>

                {categories.map((category) => (
                  <option
                    key={category._id}
                    value={category._id}
                  >
                    {category.name}
                    {!category.isActive
                      ? " (Inactive)"
                      : ""}
                  </option>
                ))}

              </select>

              {isEditing && (
                <small>
                  Parent category cannot be changed.
                </small>
              )}

            </label>
          )}

          <div className="catalog-form-grid">

            <label>
              English name *

              <input
                name="name"
                value={form.name}
                onChange={change}
                placeholder="e.g. Banarasi"
                minLength={2}
                maxLength={80}
                required
                disabled={saving}
              />
            </label>

            <label>
              Bengali name

              <input
                name="nameBn"
                value={form.nameBn}
                onChange={change}
                placeholder="যেমন: বেনারসি"
                maxLength={100}
                disabled={saving}
              />
            </label>

          </div>

          <label>
            URL slug

            <input
              name="slug"
              value={form.slug}
              onChange={change}
              placeholder="Automatically generated"
              maxLength={160}
              disabled={saving}
            />

            <small>
              Leave empty when creating to generate
              automatically.
            </small>
          </label>

          <label>
            Description

            <textarea
              name="description"
              value={form.description}
              onChange={change}
              rows={4}
              maxLength={1000}
              placeholder="Describe this collection..."
              disabled={saving}
            />

            <small>
              {form.description.length}/1000
            </small>
          </label>

          <label>
            Image URL

            <input
              type="url"
              name="imageUrl"
              value={form.imageUrl}
              onChange={change}
              placeholder="https://..."
              maxLength={2048}
              disabled={saving}
            />
          </label>

          {form.imageUrl.startsWith("https://") && (
            <img
              className="catalog-image-preview"
              src={form.imageUrl}
              alt="Category preview"
              referrerPolicy="no-referrer"
              onError={(event) => {
                event.currentTarget.style.visibility =
                  "hidden";
              }}
              onLoad={(event) => {
                event.currentTarget.style.visibility =
                  "visible";
              }}
            />
          )}

          <label>
            Display order

            <input
              type="number"
              name="displayOrder"
              value={form.displayOrder}
              onChange={change}
              min={0}
              max={100000}
              step={1}
              required
              disabled={saving}
            />

            <small>
              Lower numbers appear first.
            </small>
          </label>

          <div className="catalog-checkboxes">

            <label>
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={change}
                disabled={saving}
              />

              Active
            </label>

            <label>
              <input
                type="checkbox"
                name="isFeatured"
                checked={form.isFeatured}
                onChange={change}
                disabled={saving}
              />

              Featured
            </label>

          </div>

          <div className="catalog-form-actions">

            <button
              type="button"
              className="catalog-button catalog-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="catalog-button catalog-primary"
              disabled={saving}
            >

              {saving
                ? <LoaderCircle
                    size={17}
                    className="catalog-spin"
                  />
                : <Save size={17} />
              }

              {saving
                ? "Saving..."
                : `Save ${resource}`
              }

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}