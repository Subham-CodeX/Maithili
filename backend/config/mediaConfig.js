import { CATALOG_LIMITS } from "./catalogConfig.js";

export const MEDIA_LIMITS = Object.freeze({
  MAX_PRODUCT_IMAGES: CATALOG_LIMITS.MAX_IMAGES,

  MAX_VARIANT_IMAGES: 1,

  MAX_FILE_SIZE: 5 * 1024 * 1024,

  MAX_WIDTH: 6000,

  MAX_HEIGHT: 6000,

  MAX_INPUT_PIXELS: 36_000_000,

  MIN_WIDTH: 100,

  MIN_HEIGHT: 100,

  OUTPUT_WIDTH: 1600,

  OUTPUT_HEIGHT: 1600,

  OUTPUT_QUALITY: 85,

  UPLOAD_TIMEOUT: 60_000,
});

export const ALLOWED_IMAGE_MIME_TYPES =
  Object.freeze([
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);

export const ALLOWED_IMAGE_FORMATS =
  Object.freeze([
    "jpeg",
    "png",
    "webp",
  ]);

export const MEDIA_PURPOSE = Object.freeze({
  PRODUCT: "products",

  VARIANT: "variants",

  TEST: "tests",
});

export const getMediaRootFolder = () => {
  const folder = (
    process.env.MEDIA_ROOT_FOLDER ||
    "maithili"
  ).trim();

  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(folder)) {
    throw new Error(
      "Invalid MEDIA_ROOT_FOLDER configuration"
    );
  }

  return folder;
};

export const MEDIA_RECOVERY_CONFIG =
  Object.freeze({
    UPLOAD_LEASE_MS:
      30 * 60 * 1000,

    RECOVERY_GRACE_MS:
      5 * 60 * 1000,

    LATE_UPLOAD_RECHECK_MS:
      24 * 60 * 60 * 1000,

    RETENTION_MS:
      7 * 24 * 60 * 60 * 1000,

    RECOVERY_BATCH_SIZE: 20,
  });
