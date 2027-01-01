import ApiError from "../utils/ApiError.js";

import {
  createSlug,
} from "../utils/slugUtils.js";

const allowedFields = new Set([
  "name",
  "nameBn",
  "slug",
  "description",
  "image",
  "isActive",
  "isFeatured",
  "displayOrder",
]);

const fail = (message) => {
  throw new ApiError(
    400,
    message,
    "CATALOG_VALIDATION_ERROR"
  );
};

export const validateObjectId = (value) => {
  if (
    typeof value !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(value)
  ) {
    fail("Invalid resource identifier");
  }

  return value;
};

const validateString = (
  value,
  field,
  min,
  max
) => {
  if (typeof value !== "string") {
    fail(`${field} must be a string`);
  }

  const result = value.trim();

  if (
    result.length < min ||
    result.length > max
  ) {
    fail(
      `${field} must contain ${min}-${max} characters`
    );
  }

  return result;
};

const validateImage = (value) => {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    fail("Invalid image object");
  }

  const keys = Object.keys(value);

  if (
    keys.some(
      (key) =>
        !["url", "publicId"].includes(key)
    )
  ) {
    fail("Invalid image field");
  }

  const url = validateString(
    value.url ?? "",
    "Image URL",
    0,
    2048
  );

  if (url) {
    try {
      const parsed = new URL(url);

      if (
        parsed.protocol !== "https:" ||
        parsed.username ||
        parsed.password
      ) {
        fail("Image URL must use HTTPS");
      }
    } catch {
      fail("Invalid HTTPS image URL");
    }
  }

  return {
    url,
    publicId: validateString(
      value.publicId ?? "",
      "Image public ID",
      0,
      250
    ),
  };
};

export const validateCatalogBody = (
  body,
  {
    isSubcategory = false,
    isUpdate = false,
  } = {}
) => {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    fail("Invalid request body");
  }

  const fields = new Set(allowedFields);

  // Parent category is immutable after creation.
  if (isSubcategory && !isUpdate) {
    fields.add("category");
  }

  for (const key of Object.keys(body)) {
    if (!fields.has(key)) {
      fail(`Field '${key}' is not allowed`);
    }
  }

  const data = {};

  if (!isUpdate || "name" in body) {
    data.name = validateString(
      body.name,
      "Name",
      2,
      80
    );
  }

  if ("nameBn" in body) {
    data.nameBn = validateString(
      body.nameBn,
      "Bengali name",
      0,
      100
    );
  }

  if ("description" in body) {
    data.description = validateString(
      body.description,
      "Description",
      0,
      1000
    );
  }

  if ("slug" in body) {
    const slug = createSlug(
      validateString(
        body.slug,
        "Slug",
        1,
        160
      )
    );

    if (!slug) {
      fail("Invalid slug");
    }

    data.slug = slug;
  }

  if (!isUpdate && !data.slug) {
    data.slug = createSlug(data.name);

    if (!data.slug) {
      fail("Name cannot generate a valid slug");
    }
  }

  for (
    const field of [
      "isActive",
      "isFeatured",
    ]
  ) {
    if (field in body) {
      if (typeof body[field] !== "boolean") {
        fail(`${field} must be a boolean`);
      }

      data[field] = body[field];
    }
  }

  if ("displayOrder" in body) {
    if (
      !Number.isSafeInteger(body.displayOrder) ||
      body.displayOrder < 0 ||
      body.displayOrder > 100000
    ) {
      fail(
        "Display order must be an integer between 0 and 100000"
      );
    }

    data.displayOrder = body.displayOrder;
  }

  if ("image" in body) {
    data.image = validateImage(body.image);
  }

  if (isSubcategory && !isUpdate) {
    data.category = validateObjectId(
      body.category
    );
  }

  if (
    isUpdate &&
    Object.keys(data).length === 0
  ) {
    fail("No valid update fields provided");
  }

  return data;
};

export const validateCatalogQuery = (
  query = {}
) => {
  const parseInteger = (
    value,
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
      fail("Invalid pagination parameter");
    }

    const result = Number(value);

    if (
      !Number.isSafeInteger(result) ||
      result < min ||
      result > max
    ) {
      fail("Pagination parameter out of range");
    }

    return result;
  };

  const page = parseInteger(
    query.page,
    1,
    1,
    10000
  );

  const limit = parseInteger(
    query.limit,
    20,
    1,
    100
  );

  const search = validateString(
    query.search ?? "",
    "Search",
    0,
    100
  );

  const status = query.status ?? "all";

  if (
    !["all", "active", "inactive", "featured"]
      .includes(status)
  ) {
    fail("Invalid status filter");
  }

  const category = query.category
    ? validateObjectId(query.category)
    : null;

  return {
    page,
    limit,
    search,
    status,
    category,
  };
};