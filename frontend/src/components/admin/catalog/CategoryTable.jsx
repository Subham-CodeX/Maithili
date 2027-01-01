import {
  Folder,
  Pencil,
  Trash2,
  Star,
  Power,
  FolderTree,
} from "lucide-react";

export default function CategoryTable({
  items,
  type,
  busy,
  onEdit,
  onToggle,
  onDelete,
  onViewSubcategories,
}) {
  const isSubcategory =
    type === "subcategory";

  if (!items.length) {
    return (
      <div className="catalog-empty">

        <FolderTree size={44} />

        <h3>
          No {isSubcategory
            ? "subcategories"
            : "categories"} found
        </h3>

        <p>
          Create a new item or change your filters.
        </p>

      </div>
    );
  }

  return (
    <div className="catalog-table-wrapper">

      <table className="catalog-table">

        <thead>
          <tr>
            <th>Name</th>

            <th>
              {isSubcategory
                ? "Parent category"
                : "Subcategories"}
            </th>

            <th>Status</th>

            <th>Featured</th>

            <th>Order</th>

            <th>Actions</th>
          </tr>
        </thead>

        <tbody>

          {items.map((item) => (
            <tr key={item._id}>

              <td>

                <div className="catalog-item-name">

                  <div className="catalog-thumbnail">

                    {item.image?.url ? (
                      <img
                        src={item.image.url}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Folder size={21} />
                    )}

                  </div>

                  <div>

                    <strong>{item.name}</strong>

                    {item.nameBn && (
                      <span>{item.nameBn}</span>
                    )}

                    <small>{item.slug}</small>

                  </div>

                </div>

              </td>

              <td>

                {isSubcategory ? (
                  <div>
                    {item.category?.name ||
                      "Unknown category"}

                    {item.category?.isActive === false && (
                      <small className="catalog-parent-warning">
                        Parent inactive
                      </small>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="catalog-text-button"
                    onClick={() =>
                      onViewSubcategories(item)
                    }
                    disabled={busy}
                  >
                    {item.subcategoryCount || 0} items
                  </button>
                )}

              </td>

              <td>

                <span
                  className={
                    item.isActive
                      ? "catalog-status active"
                      : "catalog-status inactive"
                  }
                >
                  {item.isActive
                    ? "Active"
                    : "Inactive"}
                </span>

              </td>

              <td>

                {item.isFeatured ? (
                  <Star
                    size={18}
                    className="catalog-featured-star"
                    aria-label="Featured"
                  />
                ) : (
                  <span>—</span>
                )}

              </td>

              <td>
                {item.displayOrder}
              </td>

              <td>

                <div className="catalog-row-actions">

                  <button
                    type="button"
                    className="catalog-icon-button"
                    title="Edit"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => onEdit(item)}
                    disabled={busy}
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    className="catalog-icon-button"
                    title={
                      item.isActive
                        ? "Deactivate"
                        : "Activate"
                    }
                    aria-label={
                      `${item.isActive
                        ? "Deactivate"
                        : "Activate"} ${item.name}`
                    }
                    onClick={() => onToggle(item)}
                    disabled={busy}
                  >
                    <Power size={17} />
                  </button>

                  <button
                    type="button"
                    className="catalog-icon-button danger"
                    title={
                      item.isActive
                        ? "Deactivate before deleting"
                        : "Delete"
                    }
                    aria-label={`Delete ${item.name}`}
                    onClick={() => onDelete(item)}
                    disabled={
                      busy || item.isActive
                    }
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  );
}