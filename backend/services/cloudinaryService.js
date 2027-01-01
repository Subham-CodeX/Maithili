import { randomUUID } from "node:crypto";

import {
  getCloudinary,
} from "../config/cloudinary.js";

import {
  MEDIA_LIMITS,
  MEDIA_PURPOSE,
  getMediaRootFolder,
} from "../config/mediaConfig.js";

import {
  processImage,
} from "./imageProcessingService.js";

import ApiError from "../utils/ApiError.js";

const validateObjectId = (value) => {
  const id = String(value || "");

  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    throw new ApiError(
      400,
      "Invalid media resource identifier",
      "INVALID_MEDIA_RESOURCE_ID"
    );
  }

  return id.toLowerCase();
};

export const createMediaPublicId = ({
  purpose,
  sellerId,
  productId,
  variantId,
}) => {
  const root = getMediaRootFolder();

  const uniqueId = randomUUID();

  if (purpose === MEDIA_PURPOSE.TEST) {
    return `${root}/tests/${uniqueId}`;
  }

  const seller =
    validateObjectId(sellerId);

  const product =
    validateObjectId(productId);

  if (purpose === MEDIA_PURPOSE.PRODUCT) {
    return [
      root,
      "sellers",
      seller,
      "products",
      product,
      "gallery",
      uniqueId,
    ].join("/");
  }

  if (purpose === MEDIA_PURPOSE.VARIANT) {
    const variant =
      validateObjectId(variantId);

    return [
      root,
      "sellers",
      seller,
      "products",
      product,
      "variants",
      variant,
      uniqueId,
    ].join("/");
  }

  throw new ApiError(
    400,
    "Invalid media purpose",
    "INVALID_MEDIA_PURPOSE"
  );
};

const validateManagedPublicId = (
  publicId
) => {
  const root = getMediaRootFolder();

  if (
    typeof publicId !== "string" ||
    !publicId.startsWith(`${root}/`) ||
    !/^[a-zA-Z0-9_/-]+$/.test(publicId) ||
    publicId.includes("//") ||
    publicId.endsWith("/")
  ) {
    throw new ApiError(
      400,
      "Invalid managed media identifier",
      "INVALID_MEDIA_PUBLIC_ID"
    );
  }

  return publicId;
};

export const deleteCloudImage =
  async (publicId) => {
    validateManagedPublicId(publicId);

    const cloudinary = getCloudinary();

    try {
      const response =
        await cloudinary.uploader.destroy(
          publicId,
          {
            resource_type: "image",

            type: "upload",

            invalidate: true,
          }
        );

      if (
        response.result !== "ok" &&
        response.result !== "not found"
      ) {
        throw new Error(
          "Unexpected deletion response"
        );
      }

      return {
        success: true,

        publicId,

        alreadyDeleted:
          response.result === "not found",
      };
    } catch {
      throw new ApiError(
        502,
        "Unable to delete cloud image",
        "MEDIA_DELETE_FAILED"
      );
    }
  };

export const uploadProcessedImage =
  async (processedImage, options) => {
    if (
      !Buffer.isBuffer(
        processedImage?.buffer
      ) ||
      processedImage.buffer.length === 0 ||
      processedImage.format !== "webp"
    ) {
      throw new ApiError(
        400,
        "Invalid processed image",
        "INVALID_PROCESSED_IMAGE"
      );
    }

    const publicId =
      createMediaPublicId(options);

    const cloudinary = getCloudinary();

    let result;

    try {
      result = await new Promise(
        (resolve, reject) => {
          const stream =
            cloudinary.uploader.upload_stream(
              {
                public_id: publicId,

                resource_type: "image",

                type: "upload",

                format: "webp",

                overwrite: false,

                unique_filename: false,

                use_filename: false,

                timeout:
                  MEDIA_LIMITS.UPLOAD_TIMEOUT,
              },

              (error, response) => {
                if (error) {
                  return reject(error);
                }

                if (!response) {
                  return reject(
                    new Error(
                      "Empty upload response"
                    )
                  );
                }

                resolve(response);
              }
            );

          stream.once("error", reject);

          stream.end(
            processedImage.buffer
          );
        }
      );

      if (
        result.public_id !== publicId ||
        typeof result.secure_url !==
          "string" ||
        !result.secure_url.startsWith(
          "https://"
        )
      ) {
        throw new Error(
          "Invalid cloud upload response"
        );
      }

      return {
        url: result.secure_url,

        publicId: result.public_id,

        width: result.width,

        height: result.height,

        format: result.format,

        bytes: result.bytes,
      };
    } catch {
      // Best-effort cleanup for an upload
      // that may have reached Cloudinary.
      try {
        await deleteCloudImage(publicId);
      } catch {
        console.error(
          "Media cleanup required:",
          publicId
        );
      }

      throw new ApiError(
        502,
        "Unable to upload image to cloud storage",
        "MEDIA_UPLOAD_FAILED"
      );
    }
  };

export const uploadCloudImage = async (
  file,
  options
) => {
  const processedImage =
    await processImage(file);

  return uploadProcessedImage(
    processedImage,
    options
  );
};

export const uploadMultipleCloudImages =
  async (files, options) => {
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
        "Maximum image limit exceeded",
        "TOO_MANY_IMAGES"
      );
    }

    const uploadedImages = [];

    try {
      for (const file of files) {
        const image =
          await uploadCloudImage(
            file,
            options
          );

        uploadedImages.push(image);
      }

      return uploadedImages;
    } catch (error) {
      const cleanupResults =
        await Promise.allSettled(
          uploadedImages.map(
            (image) =>
              deleteCloudImage(
                image.publicId
              )
          )
        );

      cleanupResults.forEach(
        (result, index) => {
          if (
            result.status === "rejected"
          ) {
            console.error(
              "Media cleanup required:",
              uploadedImages[index].publicId
            );
          }
        }
      );

      throw error;
    }
  };
