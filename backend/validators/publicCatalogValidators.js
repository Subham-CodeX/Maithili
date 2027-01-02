import ApiError from "../utils/ApiError.js";

import {
  CATALOG_LIMITS,
} from "../config/catalogConfig.js";

export const PUBLIC_SORT_OPTIONS =
  Object.freeze([
    "newest",
    "price-asc",
    "price-desc",
    "popular",
    "rating",
    "discount",
    "relevance",
  ]);

const fail = (message) => {
  throw new ApiError(
    400,
    message,
    "INVALID_CATALOG_QUERY"
  );
};

const validateFields = (
  query,
  allowed
) => {
  for (const key of Object.keys(query)) {
    if (!allowed.includes(key)) {
      fail(`Unsupported query parameter: ${key}`);
    }
  }
};

const readText = (
  value,
  field,
  maxLength = 100
) => {
  if (value === undefined) {
    return "";
  }

  if (typeof value !== "string") {
    fail(`${field} must be a string`);
  }

  const result = value.trim();

  if (result.length > maxLength) {
    fail(
      `${field} cannot exceed ${maxLength} characters`
    );
  }

  return result;
};

const readInteger = (
  value,
  field,
  fallback,
  min,
  max
) => {
  if (value === undefined) {
    return fallback;
  }

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    fail(`${field} must be an integer`);
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    fail(
      `${field} must be between ${min} and ${max}`
    );
  }

  return number;
};

const readBoolean = (
  value,
  field
) => {
  if (value === undefined) {
    return false;
  }

  if (value === "true") return true;
  if (value === "false") return false;

  fail(`${field} must be true or false`);
};

// Convert rupees to integer paise.

const readPrice = (
  value,
  field
) => {
  if (value === undefined) {
    return null;
  }

  if (
    typeof value !== "string" ||
    !/^\d{1,7}(\.\d{1,2})?$/.test(value)
  ) {
    fail(
      `${field} must be a valid rupee amount`
    );
  }

  const paise = Math.round(
    Number(value) * 100
  );

  if (
    !Number.isSafeInteger(paise) ||
    paise < 0 ||
    paise > CATALOG_LIMITS.MAX_PRICE_PAISE
  ) {
    fail(`${field} is outside the allowed range`);
  }

  return paise;
};

export const validatePublicSlug = (
  value,
  field = "Slug",
  maxLength = 220
) => {
  const slug = readText(
    value,
    field,
    maxLength
  );

  // Unicode support for Bengali slugs.

  if (
    !slug ||
    !/^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u.test(
      slug
    )
  ) {
    fail(`${field} is invalid`);
  }

  return slug;
};

const optionalSlug = (
  value,
  field
) => {
  if (
    value === undefined ||
    value === ""
  ) {
    return "";
  }

  return validatePublicSlug(
    value,
    field,
    160
  );
};

export const validateCatalogQuery = (
  query = {}
) => {
  validateFields(query, [
    "search",
    "category",
    "subcategory",
    "fabric",
    "occasion",
    "brand",
    "color",
    "size",
    "minPrice",
    "maxPrice",
    "inStock",
    "featured",
    "sort",
    "page",
    "limit",
  ]);

  const search = readText(
    query.search,
    "Search",
    100
  );

  const category = optionalSlug(
    query.category,
    "Category"
  );

  const subcategory = optionalSlug(
    query.subcategory,
    "Subcategory"
  );

  if (subcategory && !category) {
    fail(
      "Category is required when filtering by subcategory"
    );
  }

  const minPrice = readPrice(
    query.minPrice,
    "Minimum price"
  );

  const maxPrice = readPrice(
    query.maxPrice,
    "Maximum price"
  );

  if (
    minPrice !== null &&
    maxPrice !== null &&
    minPrice > maxPrice
  ) {
    fail(
      "Minimum price cannot exceed maximum price"
    );
  }

  const sort =
    query.sort === undefined
      ? search
        ? "relevance"
        : "newest"
      : readText(
          query.sort,
          "Sort",
          30
        );

  if (
    !PUBLIC_SORT_OPTIONS.includes(sort)
  ) {
    fail("Invalid sort option");
  }

  if (
    sort === "relevance" &&
    !search
  ) {
    fail(
      "Relevance sorting requires a search term"
    );
  }

  return {
    search,
    category,
    subcategory,

    fabric: readText(
      query.fabric,
      "Fabric"
    ),

    occasion: readText(
      query.occasion,
      "Occasion"
    ),

    brand: readText(
      query.brand,
      "Brand"
    ),

    color: readText(
      query.color,
      "Color",
      80
    ),

    size: readText(
      query.size,
      "Size",
      50
    ),

    minPrice,
    maxPrice,

    inStock: readBoolean(
      query.inStock,
      "In stock"
    ),

    featured: readBoolean(
      query.featured,
      "Featured"
    ),

    sort,

    page: readInteger(
      query.page,
      "Page",
      1,
      1,
      1000
    ),

    limit: readInteger(
      query.limit,
      "Limit",
      20,
      1,
      100
    ),
  };
};

export const validateSmallListQuery = (
  query = {},
  defaultLimit = 8
) => {
  validateFields(query, [
    "limit",
  ]);

  return {
    limit: readInteger(
      query.limit,
      "Limit",
      defaultLimit,
      1,
      20
    ),
  };
};
