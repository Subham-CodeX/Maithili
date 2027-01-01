import express from "express";

import {
  protect,
  adminOnly,
  sellerOnly,
  buyerOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set(
    "Cache-Control",
    "no-store"
  );

  next();
});


router.get(
  "/admin",

  protect,

  adminOnly,

  (req, res) => {
    res.status(200).json({
      success: true,

      message:
        "Admin access granted",

      data: {
        role: req.user.role,

        user:
          req.user.toSafeObject(),
      },
    });
  }
);


router.get(
  "/seller",

  protect,

  sellerOnly,

  (req, res) => {
    res.status(200).json({
      success: true,

      message:
        "Seller access granted",

      data: {
        role: req.user.role,

        user:
          req.user.toSafeObject(),
      },
    });
  }
);

router.get(
  "/buyer",

  protect,

  buyerOnly,

  (req, res) => {
    res.status(200).json({
      success: true,

      message:
        "Buyer access granted",

      data: {
        role: req.user.role,

        user:
          req.user.toSafeObject(),
      },
    });
  }
);

export default router;