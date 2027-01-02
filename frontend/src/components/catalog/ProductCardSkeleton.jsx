export default function ProductCardSkeleton() {
  return (
    <div
      className="pc-product-card pc-skeleton-card"
      aria-hidden="true"
    >
      <div className="pc-skeleton pc-skeleton-image" />

      <div className="pc-product-content">
        <div className="pc-skeleton pc-skeleton-small" />

        <div className="pc-skeleton pc-skeleton-title" />

        <div className="pc-skeleton pc-skeleton-medium" />

        <div className="pc-skeleton pc-skeleton-price" />

        <div className="pc-skeleton pc-skeleton-medium" />
      </div>
    </div>
  );
}
