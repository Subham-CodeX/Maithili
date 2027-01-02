import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import sellerProductRoutes from "./routes/sellerProductRoutes.js";
import adminProductRoutes from "./routes/adminProductRoutes.js";
import publicCatalogRoutes from "./routes/publicCatalogRoutes.js";

import {
  notFound,

  errorHandler,
} from "./middleware/errorMiddleware.js";

import {
  apiLimiter,
} from "./middleware/rateLimitMiddleware.js";

import {
  csrfProtection,
} from "./middleware/csrfMiddleware.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());

const allowedOrigins = (
  process.env.CLIENT_URL ||
  "http://localhost:5173"
)
  .split(",")
  .map((origin) =>
    origin.trim()
  )
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",

      "Authorization",
    ],
  })
);


app.use(
  express.json({
    limit: "1mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,

    limit: "1mb",
  })
);

app.use(cookieParser());


if (
  process.env.NODE_ENV ===
  "development"
) {
  app.use(morgan("dev"));
}

app.use(
  "/api",

  apiLimiter
);


app.use(
  "/api/v1",

  csrfProtection
);

app.get(
  "/",

  (req, res) => {
    res.status(200).json({
      success: true,

      message:
        "Welcome to Maithili API",

      application:
        "Maithili - মৈথিলী",

      version: "1.0.0",
    });
  }
);


app.use(
  "/health",

  healthRoutes
);

app.use(
  "/api/v1/health",

  healthRoutes
);

app.use(
  "/api/v1/auth",

  authRoutes
);

app.use(
  "/api/v1/roles",

  roleRoutes
);

app.use(
  "/api/v1/admin/catalog",
  categoryRoutes
);

app.use(
  "/api/v1/seller/products",
  sellerProductRoutes
);

app.use(
  "/api/v1/admin/products",
  adminProductRoutes
);

app.use(
  "/api/v1/catalog",
  publicCatalogRoutes
);

app.use(notFound);
app.use(errorHandler);

export default app;