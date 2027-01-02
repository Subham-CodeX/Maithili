import express from "express";

import {
  getCategories,
  getCategory,
  listProducts,
  getProduct,
  getVariants,
  getFeatured,
  getRelated,
  getFilters,
} from "../controllers/publicCatalogController.js";

const router = express.Router();

// Prevent stale product visibility
// and availability responses.

router.use((req, res, next) => {
  res.set(
    "Cache-Control",
    "no-store"
  );

  next();
});


router.get(
  "/categories",
  getCategories
);

router.get(
  "/categories/:slug",
  getCategory
);


router.get(
  "/products",
  listProducts
);


router.get(
  "/products/featured",
  getFeatured
);

router.get(
  "/products/:slug/variants",
  getVariants
);

router.get(
  "/products/:slug/related",
  getRelated
);

router.get(
  "/products/:slug",
  getProduct
);

router.get(
  "/filters",
  getFilters
);

export default router;
