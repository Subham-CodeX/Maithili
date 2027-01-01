
import multer from "multer";

import ApiError from "../utils/ApiError.js";

import {
  MEDIA_LIMITS,
  ALLOWED_IMAGE_MIME_TYPES,
} from "../config/mediaConfig.js";

const storage = multer.memoryStorage();

const imageFileFilter = (
  req,
  file,
  callback
) => {
  const mimeType =
    file.mimetype?.toLowerCase();

  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      mimeType
    )
  ) {
    return callback(
      new ApiError(
        415,
        "Only JPEG, PNG and WebP images are allowed",
        "UNSUPPORTED_IMAGE_TYPE"
      )
    );
  }

  callback(null, true);
};

const createUploader = (maxFiles) => {
  return multer({
    storage,

    fileFilter: imageFileFilter,

    limits: {
      fileSize:
        MEDIA_LIMITS.MAX_FILE_SIZE,

      files: maxFiles,

      fields: 5,

      fieldSize: 4096,

      fieldNameSize: 100,

      parts: maxFiles + 5,
    },
  });
};

const normalizeUploadError = (error) => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case "LIMIT_FILE_SIZE":
        return new ApiError(
          413,
          "Each image must be 5 MB or smaller",
          "IMAGE_TOO_LARGE"
        );

      case "LIMIT_FILE_COUNT":
        return new ApiError(
          400,
          "Too many images uploaded",
          "TOO_MANY_IMAGES"
        );

      case "LIMIT_UNEXPECTED_FILE":
        return new ApiError(
          400,
          "Unexpected image field or too many images",
          "UNEXPECTED_IMAGE_FIELD"
        );

      default:
        return new ApiError(
          400,
          "Invalid image upload request",
          "INVALID_UPLOAD"
        );
    }
  }

  return new ApiError(
    400,
    "Unable to process image upload",
    "UPLOAD_REQUEST_FAILED"
  );
};

const wrapUpload = (handler) => {
  return (req, res, next) => {
    if (!req.is("multipart/form-data")) {
      return next(
        new ApiError(
          415,
          "Content-Type must be multipart/form-data",
          "INVALID_UPLOAD_CONTENT_TYPE"
        )
      );
    }

    handler(req, res, (error) => {
      if (error) {
        return next(
          normalizeUploadError(error)
        );
      }

      next();
    });
  };
};

export const uploadProductImages =
  wrapUpload(
    createUploader(
      MEDIA_LIMITS.MAX_PRODUCT_IMAGES
    ).array(
      "images",
      MEDIA_LIMITS.MAX_PRODUCT_IMAGES
    )
  );

export const uploadSingleImage =
  wrapUpload(
    createUploader(1).single("image")
  );

export const requireUploadedImages = (
  req,
  res,
  next
) => {
  if (
    !Array.isArray(req.files) ||
    req.files.length === 0
  ) {
    return next(
      new ApiError(
        400,
        "At least one image is required",
        "IMAGE_REQUIRED"
      )
    );
  }

  next();
};

export const requireUploadedImage = (
  req,
  res,
  next
) => {
  if (!req.file) {
    return next(
      new ApiError(
        400,
        "An image is required",
        "IMAGE_REQUIRED"
      )
    );
  }

  next();
};
