import ApiError from "../utils/ApiError.js";

export const notFound = (
  req,
  res,
  next
) => {
  next(
    new ApiError(
      404,

      `Route not found: ${req.originalUrl}`,

      "ROUTE_NOT_FOUND"
    )
  );
};

export const errorHandler = (
  err,
  req,
  res,
  next
) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode =
    err.statusCode ||
    err.status ||
    500;

  let message =
    err.message ||
    "Something went wrong";

  let code =
    err.code ||
    "INTERNAL_SERVER_ERROR";

  let details =
    err.details ||
    null;


  if (
    err.name === "CastError"
  ) {
    statusCode = 400;

    message =
      "Invalid resource identifier";

    code =
      "INVALID_RESOURCE_ID";
  }


  if (err.code === 11000) {
    statusCode = 409;

    message =
      "A record with this information already exists";

    code =
      "DUPLICATE_RESOURCE";
  }


  if (
    err.name ===
    "ValidationError"
  ) {
    statusCode = 400;

    message =
      "Database validation failed";

    code =
      "VALIDATION_ERROR";

    details =
      Object.values(
        err.errors
      ).map((item) => ({
        field: item.path,

        message: item.message,
      }));
  }


  if (
    err.type ===
    "entity.parse.failed"
  ) {
    statusCode = 400;

    message =
      "Invalid JSON request body";

    code =
      "INVALID_JSON";
  }

  if (
    !Number.isInteger(statusCode) ||
    statusCode < 400 ||
    statusCode > 599
  ) {
    statusCode = 500;
  }


  if (
    statusCode >= 500
  ) {
    console.error(
      "Server error:",

      err.name,

      err.message
    );

    if (
      process.env.NODE_ENV ===
      "production"
    ) {
      message =
        statusCode === 503
          ? "Service temporarily unavailable"
          : "Internal server error";

      details = null;

      code =
        statusCode === 503
          ? "SERVICE_UNAVAILABLE"
          : "INTERNAL_SERVER_ERROR";
    }
  }

  res.status(statusCode).json({
    success: false,

    message,

    code,

    ...(details && {
      details,
    }),

    ...(
      process.env.NODE_ENV ===
        "development" &&
      statusCode >= 500 && {
        stack: err.stack,
      }
    ),
  });
};