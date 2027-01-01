import express from "express";

import {
  protect,
  sellerOnly,
} from "../middleware/authMiddleware.js";

import {
  getCatalog,
  getStats,
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  createVariant,
  updateVariant,
  deleteVariant,
  submitProduct,
} from "../controllers/sellerProductController.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");

  next();
});

router.use(
  protect,
  sellerOnly
);

// Static routes must appear before /:id.

router.get(
  "/catalog",
  getCatalog
);

router.get(
  "/stats",
  getStats
);

// Product management

router
  .route("/")
  .get(listProducts)
  .post(createProduct);

router
  .route("/:id")
  .get(getProduct)
  .patch(updateProduct)
  .delete(deleteProduct);

// Variant management

router.post(
  "/:id/variants",
  createVariant
);

router
  .route("/:id/variants/:variantId")
  .patch(updateVariant)
  .delete(deleteVariant);

// Product submission

router.post(
  "/:id/submit",
  submitProduct
);

export default router;