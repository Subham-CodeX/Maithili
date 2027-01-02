import {
  Eye,
  ImageOff,
  Package,
} from "lucide-react";

import {
  formatProductPrice,
  getStatusLabel,
} from "../../../utils/productUtils";

import {
  getPrimaryImage,
} from "../../../utils/mediaValidation";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(
        "en-IN"
      )
    : "—";

export default function ModerationTable({
  products,
  loading,
  onReview,
}) {
  if (loading) {
    return (
      <div
        className="am-empty"
        role="status"
      >
        <div className="am-spinner" />

        Loading product submissions...
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="am-empty">
        <Package size={42} />

        <h3>No products found</h3>

        <p>
          Try changing the search or
          status filter.
        </p>
      </div>
    );
  }

  return (
    <div className="am-table-scroll">
      <table className="am-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Seller</th>
            <th>Price & Stock</th>
            <th>Status</th>
            <th>Submitted</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {products.map((product) => {
            const primary =
              getPrimaryImage(
                product.media || []
              );

            return (
              <tr key={product._id}>
                <td>
                  <div className="am-product-cell">
                    <div className="am-thumbnail">
                      {primary?.url ? (
                        <img
                          src={primary.url}
                          alt={
                            primary.alt ||
                            product.name
                          }
                          loading="lazy"
                        />
                      ) : (
                        <ImageOff size={22} />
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
                        {product.category?.name ||
                          "Unknown category"}
                      </small>

                      <small>
                        {product.subcategory?.name ||
                          "Unknown subcategory"}
                      </small>
                    </div>
                  </div>
                </td>

                <td>
                  <strong>
                    {product.seller?.name ||
                      "Unavailable seller"}
                  </strong>

                  <small>
                    {product.seller?.email ||
                      "—"}
                  </small>
                </td>

                <td>
                  <strong className="am-price">
                    {formatProductPrice(
                      product.summary
                    )}
                  </strong>

                  <small>
                    {product.summary?.variantCount ??
                      0}{" "}
                    active variants
                  </small>

                  <small>
                    {product.summary?.availableStock ??
                      0}{" "}
                    available
                  </small>
                </td>

                <td>
                  <span
                    className={
                      `am-status am-status-${product.status}`
                    }
                  >
                    {getStatusLabel(
                      product.status
                    )}
                  </span>
                </td>

                <td>
                  {formatDate(
                    product.submittedAt
                  )}
                </td>

                <td>
                  <button
                    type="button"
                    className="am-button am-outline"
                    onClick={() =>
                      onReview(product._id)
                    }
                  >
                    <Eye size={17} />

                    {product.status ===
                    "pending"
                      ? "Review"
                      : "View"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
