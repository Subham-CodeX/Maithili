export const notFound = (req, res, next) => {
  const error = new Error(
    `Route not found: ${req.originalUrl}`
  );

  res.status(404);

  next(error);
};

export const errorHandler = (
  err,
  req,
  res,
  next
) => {
  const statusCode =
    res.statusCode >= 400
      ? res.statusCode
      : err.statusCode || err.status || 500;

  res.status(statusCode).json({
    success: false,

    message:
      statusCode >= 500 &&
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Something went wrong",

    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};