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
  getModerationHistory
} from "../controllers/sellerProductController.js";

import {
  checkMediaUploadAccess,
  getMedia,
  uploadImages,
  reorderImages,
  setPrimaryImage,
  replaceImage,
  removeImage,
  uploadVariantImage,
  removeVariantImage,
} from "../controllers/productMediaController.js";

import {
  uploadProductImages,
  uploadSingleImage,
  requireUploadedImages,
  requireUploadedImage,
} from "../middleware/uploadMiddleware.js";

import {
  mediaUploadLimiter,
} from "../middleware/mediaRateLimiter.js";

const router = express.Router();

router.use((req, res, next) => {
  res.set(
    "Cache-Control",
    "no-store"
  );

  next();
});

router.use(
  protect,
  sellerOnly
);

// SELLER CATALOG

router.get(
  "/catalog",
  getCatalog
);

router.get(
  "/stats",
  getStats
);

// PRODUCT MEDIA

router.get(
  "/:id/media",
  getMedia
);

router.post(
  "/:id/media",

  mediaUploadLimiter,
  checkMediaUploadAccess,
  uploadProductImages,
  requireUploadedImages,
  uploadImages
);

router.patch(
  "/:id/media/reorder",

  reorderImages
);

router.patch(
  "/:id/media/:mediaId/primary",

  setPrimaryImage
);

router.patch(
  "/:id/media/:mediaId",

  mediaUploadLimiter,
  checkMediaUploadAccess,
  uploadSingleImage,
  requireUploadedImage,
  replaceImage
);

router.delete(
  "/:id/media/:mediaId",

  removeImage
);

// VARIANT MEDIA

router.put(
  "/:id/variants/:variantId/image",

  mediaUploadLimiter,
  checkMediaUploadAccess,
  uploadSingleImage,
  requireUploadedImage,
  uploadVariantImage
);

router.delete(
  "/:id/variants/:variantId/image",

  removeVariantImage
);

// SELLER MODERATION HISTORY

router.get(
  "/:id/moderation-history",
  getModerationHistory
);

// PRODUCT MANAGEMENT

router
  .route("/")
  .get(listProducts)
  .post(createProduct);

router
  .route("/:id")
  .get(getProduct)
  .patch(updateProduct)
  .delete(deleteProduct);

// VARIANT MANAGEMENT

router.post(
  "/:id/variants",
  createVariant
);

router
  .route("/:id/variants/:variantId")
  .patch(updateVariant)
  .delete(deleteVariant);

// PRODUCT SUBMISSION

router.post(
  "/:id/submit",
  submitProduct
);

export default router;
