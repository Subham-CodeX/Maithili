import {
  Package,
  Pencil,
  Eye,
  Trash2,
  Layers,
} from "lucide-react";

import {
  getStatusLabel,
  canEditProduct,
  canDeleteProduct,
  formatProductPrice,
} from "../../../utils/productUtils";

import {
  getPrimaryImage,
} from "../../../utils/mediaValidation";

export default function ProductTable({
  products,
  loading,
  busy,
  onOpen,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="sp-empty">
        <div className="sp-spinner" />
        <p>Loading your products...</p>
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="sp-empty">
        <Package size={48} />

        <h3>No products found</h3>

        <p>
          Create a product or change your
          search filters.
        </p>
      </div>
    );
  }

  return (
    <div className="sp-table-scroll">
      <table className="sp-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th>Price</th>
            <th>Variants</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {products.map((product) => {
            const summary =
              product.summary || {};

            const image =
              getPrimaryImage(
                product.media || []
              )?.url;

            return (
              <tr key={product._id}>
                <td>
                  <div className="sp-product-cell">
                    <div className="sp-product-image">
                      {image ? (
                        <img
                          src={image}
                          alt={product.name}
                          loading="lazy"
                        />
                      ) : (
                        <Package size={23} />
                      )}
                    </div>

                    <div>
                      <strong>
                        {product.name}
                      </strong>

                      {product.nameBn && (
                        <small>
                          {product.nameBn}
                        </small>
                      )}

                      <small>
                        {product.brand ||
                          "No brand"}
                      </small>
                    </div>
                  </div>
                </td>

                <td>
                  {product.category?.name ||
                    "—"}

                  <small>
                    {product.subcategory?.name ||
                      "—"}
                  </small>
                </td>

                <td>
                  {formatProductPrice(summary)}
                </td>

                <td>
                  <span className="sp-inline">
                    <Layers size={15} />

                    {summary.variantCount ?? 0}
                  </span>
                </td>

                <td>
                  <strong>
                    {summary.availableStock ?? 0}
                  </strong>

                  <small>
                    of {summary.totalStock ?? 0}
                  </small>
                </td>

                <td>
                  <span
                    className={`sp-status ${product.status}`}
                  >
                    {getStatusLabel(
                      product.status
                    )}
                  </span>
                </td>

                <td>
                  <div className="sp-actions">
                    <button
                      type="button"
                      className="sp-icon-button"
                      title={
                        canEditProduct(product)
                          ? "Edit product"
                          : "View product"
                      }
                      aria-label={
                        canEditProduct(product)
                          ? "Edit product"
                          : "View product"
                      }
                      disabled={busy}
                      onClick={() =>
                        onOpen(product._id)
                      }
                    >
                      {canEditProduct(product) ? (
                        <Pencil size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>

                    {canDeleteProduct(product) && (
                      <button
                        type="button"
                        className="sp-icon-button danger"
                        title="Delete draft"
                        aria-label="Delete draft"
                        disabled={busy}
                        onClick={() =>
                          onDelete(product)
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}