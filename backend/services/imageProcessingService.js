import sharp from "sharp";

import ApiError from "../utils/ApiError.js";

import {
  MEDIA_LIMITS,
  ALLOWED_IMAGE_FORMATS,
  ALLOWED_IMAGE_MIME_TYPES,
} from "../config/mediaConfig.js";

const FORMAT_MIME_MAP = Object.freeze({
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
});

const createImagePipeline = (buffer) => {
  return sharp(buffer, {
    failOn: "warning",

    limitInputPixels:
      MEDIA_LIMITS.MAX_INPUT_PIXELS,

    animated: false,
  });
};

export const validateImageFile = async (
  file
) => {
  if (
    !file ||
    !Buffer.isBuffer(file.buffer) ||
    file.buffer.length === 0
  ) {
    throw new ApiError(
      400,
      "Image file is empty or missing",
      "IMAGE_REQUIRED"
    );
  }

  if (
    file.buffer.length >
    MEDIA_LIMITS.MAX_FILE_SIZE
  ) {
    throw new ApiError(
      413,
      "Image must be 5 MB or smaller",
      "IMAGE_TOO_LARGE"
    );
  }

  const mimeType =
    file.mimetype?.toLowerCase();

  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      mimeType
    )
  ) {
    throw new ApiError(
      415,
      "Unsupported image type",
      "UNSUPPORTED_IMAGE_TYPE"
    );
  }

  let metadata;

  try {
    metadata = await createImagePipeline(
      file.buffer
    ).metadata();
  } catch {
    throw new ApiError(
      400,
      "Image is corrupted, invalid or too large",
      "INVALID_IMAGE_CONTENT"
    );
  }

  if (
    !ALLOWED_IMAGE_FORMATS.includes(
      metadata.format
    )
  ) {
    throw new ApiError(
      415,
      "Unsupported actual image format",
      "UNSUPPORTED_IMAGE_FORMAT"
    );
  }

  if (
    FORMAT_MIME_MAP[metadata.format] !==
    mimeType
  ) {
    throw new ApiError(
      415,
      "Image content does not match its declared type",
      "IMAGE_TYPE_MISMATCH"
    );
  }

  if ((metadata.pages || 1) > 1) {
    throw new ApiError(
      400,
      "Animated images are not supported",
      "ANIMATED_IMAGE_NOT_ALLOWED"
    );
  }

  const { width, height } = metadata;

  if (
    !width ||
    !height ||
    width < MEDIA_LIMITS.MIN_WIDTH ||
    height < MEDIA_LIMITS.MIN_HEIGHT
  ) {
    throw new ApiError(
      400,
      "Image must be at least 100 × 100 pixels",
      "IMAGE_DIMENSIONS_TOO_SMALL"
    );
  }

  if (
    width > MEDIA_LIMITS.MAX_WIDTH ||
    height > MEDIA_LIMITS.MAX_HEIGHT ||
    width * height >
      MEDIA_LIMITS.MAX_INPUT_PIXELS
  ) {
    throw new ApiError(
      400,
      "Image dimensions exceed the allowed limit",
      "IMAGE_DIMENSIONS_TOO_LARGE"
    );
  }

  return metadata;
};

export const processImage = async (file) => {
  const metadata =
    await validateImageFile(file);

  try {
    const { data, info } =
      await createImagePipeline(
        file.buffer
      )
        .rotate()
        .resize({
          width:
            MEDIA_LIMITS.OUTPUT_WIDTH,

          height:
            MEDIA_LIMITS.OUTPUT_HEIGHT,

          fit: "inside",

          withoutEnlargement: true,
        })
        .toColourspace("srgb")
        .webp({
          quality:
            MEDIA_LIMITS.OUTPUT_QUALITY,

          effort: 4,
        })
        .toBuffer({
          resolveWithObject: true,
        });

    return {
      buffer: data,

      format: "webp",

      mimeType: "image/webp",

      width: info.width,

      height: info.height,

      bytes: data.length,

      originalBytes:
        file.buffer.length,

      originalFormat:
        metadata.format,
    };
  } catch {
    throw new ApiError(
      400,
      "Unable to decode and optimize image",
      "IMAGE_PROCESSING_FAILED"
    );
  }
};

export const processMultipleImages =
  async (files) => {
    if (
      !Array.isArray(files) ||
      files.length === 0
    ) {
      throw new ApiError(
        400,
        "At least one image is required",
        "IMAGE_REQUIRED"
      );
    }

    if (
      files.length >
      MEDIA_LIMITS.MAX_PRODUCT_IMAGES
    ) {
      throw new ApiError(
        400,
        "Maximum product image limit exceeded",
        "TOO_MANY_IMAGES"
      );
    }

    const processedImages = [];

    // Sequential processing reduces
    // peak memory and CPU consumption.
    for (const file of files) {
      const processed =
        await processImage(file);

      processedImages.push(processed);
    }

    return processedImages;
  };
