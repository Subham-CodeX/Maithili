import ApiError from "../utils/ApiError.js";

import {
  PRODUCT_STATUS,
} from "../config/catalogConfig.js";

import {
  assertValidId,
} from "../services/catalogService.js";

const invalid = (message) => {
  throw new ApiError(
    400,
    message,
    "INVALID_MODERATION_REQUEST"
  );
};

const validateFields = (
  input,
  allowed
) => {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    invalid("Invalid request data");
  }

  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) {
      invalid(
        `Unsupported field: ${key}`
      );
    }
  }
};

const parseInteger = (
  value,
  fallback,
  min,
  max,
  field
) => {
  if (value === undefined) {
    return fallback;
  }

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    invalid(`${field} must be an integer`);
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    invalid(
      `${field} must be between ${min} and ${max}`
    );
  }

  return number;
};

export const validateModerationQuery =
  (query) => {
    validateFields(query, [
      "page",
      "limit",
      "status",
      "search",
      "seller",
      "category",
      "sort",
    ]);

    const page = parseInteger(
      query.page,
      1,
      1,
      10000,
      "Page"
    );

    const limit = parseInteger(
      query.limit,
      20,
      1,
      100,
      "Limit"
    );

    const status =
      query.status ??
      PRODUCT_STATUS.PENDING;

    if (
      ![
        "all",
        PRODUCT_STATUS.PENDING,
        PRODUCT_STATUS.APPROVED,
        PRODUCT_STATUS.REJECTED,
      ].includes(status)
    ) {
      invalid(
        "Invalid moderation status"
      );
    }

    const search =
      query.search ?? "";

    if (
      typeof search !== "string" ||
      search.length > 100
    ) {
      invalid(
        "Search must contain at most 100 characters"
      );
    }

    const sort =
      query.sort ?? "newest";

    if (
      ![
        "newest",
        "oldest",
        "recently-reviewed",
      ].includes(sort)
    ) {
      invalid("Invalid sort option");
    }

    if (query.seller !== undefined) {
      assertValidId(
        query.seller,
        "Seller"
      );
    }

    if (query.category !== undefined) {
      assertValidId(
        query.category,
        "Category"
      );
    }

    return {
      page,
      limit,
      status,
      search: search.trim(),
      sort,
      seller: query.seller,
      category: query.category,
    };
  };

export const validateReviewBody =
  (body, action) => {
    validateFields(
      body,

      action === "approved"
        ? ["expectedVersion"]
        : [
            "expectedVersion",
            "reason",
          ]
    );

    if (
      !Number.isSafeInteger(
        body.expectedVersion
      ) ||
      body.expectedVersion < 0
    ) {
      invalid(
        "A valid expectedVersion is required"
      );
    }

    let reason = "";

    if (action === "rejected") {
      if (
        typeof body.reason !==
        "string"
      ) {
        invalid(
          "Rejection reason is required"
        );
      }

      reason = body.reason.trim();

      if (
        reason.length < 10 ||
        reason.length > 1000
      ) {
        invalid(
          "Rejection reason must contain 10 to 1000 characters"
        );
      }
    }

    return {
      expectedVersion:
        body.expectedVersion,

      reason,
    };
  };

export const validateHistoryQuery =
  (query) => {
    validateFields(query, [
      "page",
      "limit",
    ]);

    return {
      page: parseInteger(
        query.page,
        1,
        1,
        10000,
        "Page"
      ),

      limit: parseInteger(
        query.limit,
        20,
        1,
        100,
        "Limit"
      ),
    };
  };
