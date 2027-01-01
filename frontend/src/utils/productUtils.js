export const PRODUCT_STATUSES = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
];

export const getStatusLabel = (status) =>
  PRODUCT_STATUSES.find(
    (item) => item.value === status
  )?.label || status;

export const canEditProduct = (product) =>
  ["draft", "rejected"].includes(
    product?.status
  );

export const canDeleteProduct = (product) =>
  product?.status === "draft" &&
  !product.submittedAt &&
  !product.publishedAt &&
  !product.soldCount &&
  !product.media?.length;

export const getEntityId = (value) =>
  typeof value === "object"
    ? value?._id || ""
    : value || "";


export const formatPrice = (paise) => {
  if (paise === null || paise === undefined) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
};

export const paiseToRupees = (paise) =>
  paise === null || paise === undefined
    ? ""
    : String(paise / 100);

export const rupeesToPaise = (value) => {
  const input = String(value).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(input)) {
    throw new Error(
      "Enter a valid price with up to two decimal places."
    );
  }

  const [whole, decimal = ""] = input.split(".");

  const paise =
    Number(whole) * 100 +
    Number(decimal.padEnd(2, "0"));

  if (
    !Number.isSafeInteger(paise) ||
    paise <= 0
  ) {
    throw new Error("Invalid price.");
  }

  return paise;
};

export const calculateDiscount = (
  mrp,
  sellingPrice
) => {
  if (
    !Number.isFinite(mrp) ||
    !Number.isFinite(sellingPrice) ||
    mrp <= 0 ||
    sellingPrice <= 0 ||
    sellingPrice > mrp
  ) {
    return 0;
  }

  return Math.round(
    ((mrp - sellingPrice) / mrp) * 100
  );
};

export const getAvailableStock = (variant) =>
  Math.max(
    0,
    Number(variant.stock || 0) -
      Number(variant.reservedStock || 0)
  );

export const getStockStatus = (variant) => {
  const available = getAvailableStock(variant);

  if (!variant.isActive) {
    return "Inactive";
  }

  if (available === 0) {
    return "Out of stock";
  }

  if (
    available <= variant.lowStockThreshold
  ) {
    return "Low stock";
  }

  return "In stock";
};

export const formatProductPrice = (summary) => {
  if (summary?.minPrice == null) {
    return "Not priced";
  }

  if (summary.minPrice === summary.maxPrice) {
    return formatPrice(summary.minPrice);
  }

  return `${formatPrice(summary.minPrice)} – ${formatPrice(
    summary.maxPrice
  )}`;
};