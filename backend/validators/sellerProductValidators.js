import ApiError from "../utils/ApiError.js";

import {
  CATALOG_LIMITS,
} from "../config/catalogConfig.js";

import {
  assertValidId,
} from "../services/catalogService.js";

const fail = (message) => {
  throw new ApiError(
    400,
    message,
    "PRODUCT_VALIDATION_ERROR"
  );
};

const assertObject = (value) => {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    fail("Invalid request object");
  }
};

const assertFields = (body, allowed) => {
  assertObject(body);

  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) {
      fail(`Field '${key}' is not allowed`);
    }
  }
};

const text = (
  value,
  field,
  min = 0,
  max = 150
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

const integer = (
  value,
  field,
  min,
  max
) => {
  if (
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    fail(
      `${field} must be an integer between ${min} and ${max}`
    );
  }

  return value;
};

const boolean = (value, field) => {
  if (typeof value !== "boolean") {
    fail(`${field} must be a boolean`);
  }

  return value;
};

const attributes = (
  value,
  maxValueLength = 200
) => {
  if (
    !Array.isArray(value) ||
    value.length > CATALOG_LIMITS.MAX_ATTRIBUTES
  ) {
    fail("Invalid attributes");
  }

  return value.map((item) => {
    assertFields(item, ["name", "value"]);

    return {
      name: text(item.name, "Attribute name", 1, 80),

      value: text(
        item.value,
        "Attribute value",
        1,
        maxValueLength
      ),
    };
  });
};


export const validateProductBody = (
  body,
  isUpdate = false
) => {
  const allowed = [
    "name",
    "nameBn",
    "category",
    "subcategory",
    "brand",
    "shortDescription",
    "description",
    "fabric",
    "occasion",
    "careInstructions",
    "countryOfOrigin",
    "specifications",
    "tags",
    "returnPolicy",
  ];

  assertFields(body, allowed);

  const data = {};

  if (!isUpdate || "name" in body) {
    data.name = text(
      body.name,
      "Product name",
      3,
      CATALOG_LIMITS.PRODUCT_NAME_MAX
    );
  }

  if (!isUpdate || "description" in body) {
    data.description = text(
      body.description,
      "Description",
      10,
      CATALOG_LIMITS.DESCRIPTION_MAX
    );
  }

  for (const field of [
    "category",
    "subcategory",
  ]) {
    if (!isUpdate || field in body) {
      if (typeof body[field] !== "string") {
        fail(`${field} must be an identifier`);
      }

      assertValidId(body[field], field);

      data[field] = body[field];
    }
  }

  const optionalStrings = {
    nameBn: 150,
    brand: 100,
    shortDescription: 300,
    fabric: 100,
    occasion: 100,
    careInstructions: 500,
    countryOfOrigin: 100,
  };

  for (const [field, max] of Object.entries(
    optionalStrings
  )) {
    if (field in body) {
      data[field] = text(
        body[field],
        field,
        0,
        max
      );
    }
  }

  if ("specifications" in body) {
    data.specifications = attributes(
      body.specifications
    );
  }

  if ("tags" in body) {
    if (
      !Array.isArray(body.tags) ||
      body.tags.length > CATALOG_LIMITS.MAX_TAGS
    ) {
      fail("Maximum 15 tags allowed");
    }

    data.tags = [
      ...new Set(
        body.tags.map((tag) =>
          text(tag, "Tag", 1, 50).toLowerCase()
        )
      ),
    ];
  }

  if ("returnPolicy" in body) {
    assertFields(body.returnPolicy, [
      "isReturnable",
      "returnDays",
    ]);

    const isReturnable = boolean(
      body.returnPolicy.isReturnable,
      "Returnable"
    );

    data.returnPolicy = {
      isReturnable,

      returnDays: isReturnable
        ? integer(
            body.returnPolicy.returnDays,
            "Return days",
            1,
            30
          )
        : 0,
    };
  }

  if (
    isUpdate &&
    Object.keys(data).length === 0
  ) {
    fail("No valid update fields supplied");
  }

  return data;
};

export const validateVariantBody = (
  body,
  isUpdate = false
) => {
  assertFields(body, [
    "sku",
    "color",
    "size",
    "design",
    "attributes",
    "mrp",
    "sellingPrice",
    "stock",
    "lowStockThreshold",
    "weightGrams",
    "isActive",
    "isDefault",
  ]);

  const data = {};

  if ("sku" in body) {
    const value = body.sku;

    if (
      value === null ||
      (
        typeof value === "string" &&
        value.trim() === ""
      )
    ) {
      data.sku = undefined;
    } else {
      data.sku = text(
        value,
        "SKU",
        3,
        80
      ).toUpperCase();

      if (
        !/^[A-Z0-9_-]+$/.test(data.sku)
      ) {
        fail("Invalid SKU format");
      }
    }
  }

  for (const field of [
    "mrp",
    "sellingPrice",
  ]) {
    if (!isUpdate || field in body) {
      data[field] = integer(
        body[field],
        field,
        1,
        CATALOG_LIMITS.MAX_PRICE_PAISE
      );
    }
  }

  for (const field of [
    "stock",
    "lowStockThreshold",
    "weightGrams",
  ]) {
    if (field in body) {
      data[field] = integer(
        body[field],
        field,
        0,
        CATALOG_LIMITS.MAX_STOCK
      );
    }
  }

  if ("color" in body) {
    assertFields(body.color, [
      "name",
      "hex",
    ]);

    const hex = text(
      body.color.hex ?? "",
      "Colour hex",
      0,
      7
    );

    if (!/^(#[0-9A-Fa-f]{6})?$/.test(hex)) {
      fail("Invalid colour hex code");
    }

    data.color = {
      name: text(
        body.color.name ?? "",
        "Colour name",
        0,
        80
      ),

      hex,
    };
  }

  if ("size" in body) {
    data.size = text(
      body.size,
      "Size",
      1,
      50
    );
  }

  if ("design" in body) {
    data.design = text(
      body.design,
      "Design",
      0,
      100
    );
  }

  if ("attributes" in body) {
    data.attributes = attributes(
      body.attributes,
      150
    );
  }

  for (const field of [
    "isActive",
    "isDefault",
  ]) {
    if (field in body) {
      data[field] = boolean(
        body[field],
        field
      );
    }
  }

  if (
    isUpdate &&
    Object.keys(data).length === 0
  ) {
    fail("No valid variant update fields");
  }

  return data;
};