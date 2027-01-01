import {
  validationResult,
} from "express-validator";

import ApiError from "../utils/ApiError.js";

export const validateRequest = (
  req,
  res,
  next
) => {
  const errors =
    validationResult(req);

  if (errors.isEmpty()) {
    return next();
  }

  const formattedErrors =
    errors
      .array({
        onlyFirstError: true,
      })
      .map((error) => ({
        field:
          error.path ||
          error.param ||
          "request",

        message:
          error.msg,
      }));

  return next(
    new ApiError(
      400,

      "Request validation failed",

      "VALIDATION_ERROR",

      formattedErrors
    )
  );
};