import express from "express";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

import {
  getStats,
  listProducts,
  getProduct,
  getHistory,
  approveProduct,
  rejectProduct,
} from "../controllers/adminProductController.js";

const router = express.Router();

router.use(
  (req, res, next) => {
    res.set(
      "Cache-Control",
      "no-store"
    );

    next();
  }
);

router.use(
  protect,
  adminOnly
);

router.get(
  "/stats",
  getStats
);

router.get(
  "/",
  listProducts
);

// Product review details.

router.get(
  "/:id/history",
  getHistory
);

router.get(
  "/:id",
  getProduct
);

// Moderation decisions.

router.post(
  "/:id/approve",
  approveProduct
);

router.post(
  "/:id/reject",
  rejectProduct
);

export default router;
