import ApiError from "../utils/ApiError.js";

const safeMethods = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

export const csrfProtection = (
  req,
  res,
  next
) => {
  if (
    safeMethods.has(req.method)
  ) {
    return next();
  }

  const allowedOrigins = (
    process.env.CLIENT_URL ||
    "http://localhost:5173"
  )
    .split(",")
    .map((origin) =>
      origin.trim()
    )
    .filter(Boolean);

  const origin =
    req.get("origin");

  if (
    !origin ||
    !allowedOrigins.includes(origin)
  ) {
    return next(
      new ApiError(
        403,

        "Request origin is not allowed",

        "INVALID_REQUEST_ORIGIN"
      )
    );
  }

  return next();
};