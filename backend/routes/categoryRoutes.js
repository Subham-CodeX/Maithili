import express from "express";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

import {
  getStats,
  categoryController,
  subcategoryController,
} from "../controllers/categoryController.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");

  next();
});


router.use(
  protect,
  adminOnly
);

router.get(
  "/stats",
  getStats
);

// CATEGORY ROUTES

router
  .route("/categories")
  .get(categoryController.list)
  .post(categoryController.create);

router
  .route("/categories/:id")
  .get(categoryController.get)
  .patch(categoryController.update)
  .delete(categoryController.remove);

// SUBCATEGORY ROUTES

router
  .route("/subcategories")
  .get(subcategoryController.list)
  .post(subcategoryController.create);

router
  .route("/subcategories/:id")
  .get(subcategoryController.get)
  .patch(subcategoryController.update)
  .delete(subcategoryController.remove);

export default router;