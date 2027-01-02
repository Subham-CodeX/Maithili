import mongoose from "mongoose";

import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";

import ApiError from "../utils/ApiError.js";

import {
  PRODUCT_STATUS,
  MEDIA_TYPE,
} from "../config/catalogConfig.js";

import {
  MEDIA_LIMITS,
  MEDIA_PURPOSE,
} from "../config/mediaConfig.js";

import {
  assertValidId,
  getOwnedProduct,
} from "./catalogService.js";

import {
  uploadCloudImage,
  uploadMultipleCloudImages,
} from "./cloudinaryService.js";

import {
  enqueueMediaCleanup,
} from "./mediaCleanupService.js";

import {
  commitUploadIntents,
  abandonUploadIntents,
} from "./mediaUploadIntentService.js";

const editableStatuses = [
  PRODUCT_STATUS.DRAFT,
  PRODUCT_STATUS.REJECTED,
];

const assertEditable = (product) => {
  if (
    !editableStatuses.includes(
      product.status
    )
  ) {
    throw new ApiError(
      409,
      "Product media cannot be edited in its current status",
      "PRODUCT_MEDIA_LOCKED"
    );
  }
};

const getEditableProduct = async (
  sellerId,
  productId
) => {
  const product = await getOwnedProduct({
    sellerId,
    productId,
  });

  assertEditable(product);

  return product;
};

const lockProduct = async (
  sellerId,
  productId,
  session
) => {
  assertValidId(
    productId,
    "Product"
  );

  const product =
    await Product.findOneAndUpdate(
      {
        _id: productId,
        seller: sellerId,
      },

      {
        $inc: {
          __v: 1,
        },
      },

      {
        session,
        returnDocument: "after",
      }
    );

  if (!product) {
    throw new ApiError(
      404,
      "Product not found",
      "PRODUCT_NOT_FOUND"
    );
  }

  assertEditable(product);

  return product;
};

const transaction = async (
  callback
) => {
  try {
    return await mongoose.connection
      .transaction(callback);
  } catch (error) {
    if (
      error.name === "VersionError"
    ) {
      throw new ApiError(
        409,
        "Product changed. Refresh and try again.",
        "PRODUCT_MEDIA_CONFLICT"
      );
    }

    throw error;
  }
};

const getImages = (product) => {
  return product.media.filter(
    (item) =>
      item.type === MEDIA_TYPE.IMAGE
  );
};

const normalizeGallery = (
  product
) => {
  const items = [
    ...product.media,
  ].sort(
    (a, b) =>
      a.displayOrder -
      b.displayOrder
  );

  for (const item of items) {
    if (!item._id) {
      item._id =
        new mongoose.Types.ObjectId();
    }
  }

  const primary =
    items.find(
      (item) =>
        item.type === MEDIA_TYPE.IMAGE &&
        item.isPrimary
    ) ||

    items.find(
      (item) =>
        item.type === MEDIA_TYPE.IMAGE
    );

  if (primary) {
    const index =
      items.indexOf(primary);

    items.splice(index, 1);
    items.unshift(primary);
  }

  items.forEach(
    (item, index) => {
      item.displayOrder = index;

      item.isPrimary =
        item === primary;
    }
  );

  product.media = items;

  return product.media;
};

const findImage = (
  product,
  mediaId
) => {
  assertValidId(
    mediaId,
    "Media"
  );

  const image =
    product.media.find(
      (item) =>
        String(item._id) ===
          String(mediaId) &&

        item.type === MEDIA_TYPE.IMAGE
    );

  if (!image) {
    throw new ApiError(
      404,
      "Product image not found",
      "MEDIA_NOT_FOUND"
    );
  }

  return image;
};

const assertGalleryCapacity = (
  product,
  additionalCount
) => {
  if (
    getImages(product).length +
      additionalCount >
    MEDIA_LIMITS.MAX_PRODUCT_IMAGES
  ) {
    throw new ApiError(
      409,
      "Maximum 8 product images allowed",
      "PRODUCT_IMAGE_LIMIT"
    );
  }
};

const getGalleryResult = (
  product
) => {
  const media = [
    ...product.media,
  ].sort(
    (a, b) =>
      a.displayOrder -
      b.displayOrder
  );

  const images = media.filter(
    (item) =>
      item.type === MEDIA_TYPE.IMAGE
  );

  return {
    productId: product._id,

    status: product.status,

    media,

    imageCount: images.length,

    maxImages:
      MEDIA_LIMITS.MAX_PRODUCT_IMAGES,

    remainingImages:
      MEDIA_LIMITS.MAX_PRODUCT_IMAGES -
      images.length,

    primaryImage:
      images.find(
        (item) => item.isPrimary
      ) || images[0] || null,

    canEdit:
      editableStatuses.includes(
        product.status
      ),
  };
};

const validateAlt = (
  value
) => {
  if (value === undefined) {
    return "";
  }

  if (
    typeof value !== "string" ||
    value.length > 150
  ) {
    throw new ApiError(
      400,
      "Image alt text must be at most 150 characters",
      "INVALID_IMAGE_ALT"
    );
  }

  return value.trim();
};

const imageData = (
  uploaded
) => ({
  url: uploaded.url,

  publicId: uploaded.publicId,
  width: uploaded.width,
  height: uploaded.height,
  format: uploaded.format,
  bytes: uploaded.bytes,
});

const queueRollback = async (
  uploadedImages
) => {
  await abandonUploadIntents(
    uploadedImages,

    "Product media transaction not committed"
  );
};

export const authorizeMediaUpload =
  async ({
    sellerId,
    productId,
    variantId,
    mediaId,
  }) => {
    const product =
      await getEditableProduct(
        sellerId,
        productId
      );

    if (mediaId) {
      findImage(
        product,
        mediaId
      );
    }

    if (variantId) {
      assertValidId(
        variantId,
        "Variant"
      );

      const variant =
        await ProductVariant.exists({
          _id: variantId,
          product: product._id,
        });

      if (!variant) {
        throw new ApiError(
          404,
          "Variant not found",
          "VARIANT_NOT_FOUND"
        );
      }
    }

    if (!mediaId && !variantId) {
      assertGalleryCapacity(
        product,
        1
      );
    }

    return true;
  };


export const getProductMedia =
  async (
    sellerId,
    productId
  ) => {
    const product =
      await getOwnedProduct({
        sellerId,
        productId,
      });

    const variants =
      await ProductVariant.find({
        product: product._id,
      })
        .select(
          "sku color size design image isActive isDefault"
        )
        .sort({
          isDefault: -1,
          createdAt: 1,
        });

    return {
      ...getGalleryResult(product),

      variants,
    };
  };


export const addProductImages =
  async (
    sellerId,
    productId,
    files
  ) => {
    const product =
      await getEditableProduct(
        sellerId,
        productId
      );

    assertGalleryCapacity(
      product,
      files.length
    );

    const uploadedImages =
      await uploadMultipleCloudImages(
        files,

        {
          purpose:
            MEDIA_PURPOSE.PRODUCT,

          sellerId,

          productId,
        }
      );

    try {
      return await transaction(
        async (session) => {
          const lockedProduct =
            await lockProduct(
              sellerId,
              productId,
              session
            );

          assertGalleryCapacity(
            lockedProduct,
            uploadedImages.length
          );

          normalizeGallery(
            lockedProduct
          );

          for (
            const uploaded of uploadedImages
          ) {
            lockedProduct.media.push({
              ...imageData(uploaded),

              type: MEDIA_TYPE.IMAGE,

              alt: lockedProduct.name
                .slice(0, 150),

              isPrimary: false,

              displayOrder:
                lockedProduct.media.length,
            });
          }

          normalizeGallery(
            lockedProduct
          );

          await lockedProduct.save({
            session,
          });

          await commitUploadIntents(
            uploadedImages,
            session
          );

          return getGalleryResult(
            lockedProduct
          );
        }
      );
    } catch (error) {
      await queueRollback(
        uploadedImages
      );

      throw error;
    }
  };


export const setPrimaryProductImage =
  async (
    sellerId,
    productId,
    mediaId
  ) => {
    return transaction(
      async (session) => {
        const product =
          await lockProduct(
            sellerId,
            productId,
            session
          );

        normalizeGallery(product);

        const image = findImage(
          product,
          mediaId
        );

        for (
          const item of product.media
        ) {
          item.isPrimary =
            String(item._id) ===
            String(image._id);
        }

        normalizeGallery(product);

        await product.save({
          session,
        });

        return getGalleryResult(
          product
        );
      }
    );
  };


export const reorderProductImages =
  async (
    sellerId,
    productId,
    mediaIds
  ) => {
    if (
      !Array.isArray(mediaIds) ||
      mediaIds.length === 0 ||
      mediaIds.length >
        MEDIA_LIMITS.MAX_PRODUCT_IMAGES ||
      mediaIds.some(
        (id) =>
          typeof id !== "string" ||
          !/^[a-fA-F0-9]{24}$/.test(id)
      )
    ) {
      throw new ApiError(
        400,
        "Invalid image order",
        "INVALID_MEDIA_ORDER"
      );
    }

    const ids = mediaIds.map(
      (id) => id.toLowerCase()
    );

    if (
      new Set(ids).size !== ids.length
    ) {
      throw new ApiError(
        400,
        "Duplicate media identifiers",
        "DUPLICATE_MEDIA_IDS"
      );
    }

    return transaction(
      async (session) => {
        const product =
          await lockProduct(
            sellerId,
            productId,
            session
          );

        normalizeGallery(product);

        const images =
          getImages(product);

        const imageMap = new Map(
          images.map(
            (image) => [
              String(image._id),
              image,
            ]
          )
        );

        if (
          ids.length !== images.length ||
          ids.some(
            (id) => !imageMap.has(id)
          )
        ) {
          throw new ApiError(
            409,
            "Image order must contain every current gallery image",
            "MEDIA_ORDER_CONFLICT"
          );
        }

        const orderedImages =
          ids.map(
            (id, index) => {
              const image =
                imageMap.get(id);

              image.isPrimary =
                index === 0;

              return image;
            }
          );

        const otherMedia =
          product.media.filter(
            (item) =>
              item.type !==
              MEDIA_TYPE.IMAGE
          );

        product.media = [
          ...orderedImages,
          ...otherMedia,
        ];

        product.media.forEach(
          (item, index) => {
            item.displayOrder =
              index;
          }
        );

        normalizeGallery(product);

        await product.save({
          session,
        });

        return getGalleryResult(
          product
        );
      }
    );
  };


export const replaceProductImage =
  async (
    sellerId,
    productId,
    mediaId,
    file,
    alt
  ) => {
    const product =
      await getEditableProduct(
        sellerId,
        productId
      );

    const original =
      findImage(product, mediaId);

    const originalPublicId =
      original.publicId;

    const nextAlt =
      alt === undefined
        ? original.alt
        : validateAlt(alt);

    const uploaded =
      await uploadCloudImage(
        file,

        {
          purpose:
            MEDIA_PURPOSE.PRODUCT,

          sellerId,

          productId,
        }
      );

    try {
      return await transaction(
        async (session) => {
          const lockedProduct =
            await lockProduct(
              sellerId,
              productId,
              session
            );

          const image =
            findImage(
              lockedProduct,
              mediaId
            );

          if (
            image.publicId !==
            originalPublicId
          ) {
            throw new ApiError(
              409,
              "Image changed during upload",
              "PRODUCT_MEDIA_CONFLICT"
            );
          }

          const oldPublicId =
            image.publicId;

          Object.assign(
            image,

            imageData(uploaded),

            {
              alt: nextAlt,
            }
          );

          normalizeGallery(
            lockedProduct
          );

          await lockedProduct.save({
            session,
          });

          await commitUploadIntents(
            [uploaded],
            session
          );

          await enqueueMediaCleanup(
            oldPublicId,
            session
          );

          return getGalleryResult(
            lockedProduct
          );
        }
      );
    } catch (error) {
      await queueRollback([
        uploaded,
      ]);

      throw error;
    }
  };


export const deleteProductImage =
  async (
    sellerId,
    productId,
    mediaId
  ) => {
    return transaction(
      async (session) => {
        const product =
          await lockProduct(
            sellerId,
            productId,
            session
          );

        const image = findImage(
          product,
          mediaId
        );

        const publicId =
          image.publicId;

        product.media =
          product.media.filter(
            (item) =>
              String(item._id) !==
              String(mediaId)
          );

        normalizeGallery(product);

        await product.save({
          session,
        });

        await enqueueMediaCleanup(
          publicId,
          session
        );

        return getGalleryResult(
          product
        );
      }
    );
  };


const getVariant = async (
  productId,
  variantId,
  session = null
) => {
  assertValidId(
    variantId,
    "Variant"
  );

  const variant =
    await ProductVariant.findOne({
      _id: variantId,
      product: productId,
    }).session(session);

  if (!variant) {
    throw new ApiError(
      404,
      "Variant not found",
      "VARIANT_NOT_FOUND"
    );
  }

  return variant;
};


export const saveVariantImage =
  async (
    sellerId,
    productId,
    variantId,
    file
  ) => {
    await getEditableProduct(
      sellerId,
      productId
    );

    const originalVariant =
      await getVariant(
        productId,
        variantId
      );

    const originalPublicId =
      originalVariant.image
        ?.publicId || "";

    const originalUrl =
      originalVariant.image
        ?.url || "";

    const uploaded =
      await uploadCloudImage(
        file,

        {
          purpose:
            MEDIA_PURPOSE.VARIANT,

          sellerId,

          productId,

          variantId,
        }
      );

    try {
      return await transaction(
        async (session) => {
          await lockProduct(
            sellerId,
            productId,
            session
          );

          const variant =
            await getVariant(
              productId,
              variantId,
              session
            );

          const oldPublicId =
            variant.image
              ?.publicId || "";

          const oldUrl =
            variant.image
              ?.url || "";

          if (
            oldPublicId !==
              originalPublicId ||

            oldUrl !== originalUrl
          ) {
            throw new ApiError(
              409,
              "Variant image changed during upload",
              "VARIANT_IMAGE_CONFLICT"
            );
          }

          variant.image =
            imageData(uploaded);

          await variant.save({
            session,
          });

          await commitUploadIntents(
            [uploaded],
            session
          );

          await enqueueMediaCleanup(
            oldPublicId,
            session
          );

          return variant;
        }
      );
    } catch (error) {
      await queueRollback([
        uploaded,
      ]);

      throw error;
    }
  };


export const deleteVariantImage =
  async (
    sellerId,
    productId,
    variantId
  ) => {
    return transaction(
      async (session) => {
        await lockProduct(
          sellerId,
          productId,
          session
        );

        const variant =
          await getVariant(
            productId,
            variantId,
            session
          );

        const publicId =
          variant.image?.publicId;

        variant.image = {
          url: "",
          publicId: "",
          width: 0,
          height: 0,
          format: "",
          bytes: 0,
        };

        await variant.save({
          session,
        });

        await enqueueMediaCleanup(
          publicId,
          session
        );

        return variant;
      }
    );
  };
