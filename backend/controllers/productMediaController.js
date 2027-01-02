import asyncHandler from "../utils/asyncHandler.js";

import ApiError from "../utils/ApiError.js";

import {
  authorizeMediaUpload,
  getProductMedia,
  addProductImages,
  reorderProductImages,
  setPrimaryProductImage,
  replaceProductImage,
  deleteProductImage,
  saveVariantImage,
  deleteVariantImage,
} from "../services/productMediaService.js";

const respond = (
  res,
  data,
  message,
  status = 200
) => {
  res.status(status).json({
    success: true,
    message,
    data,
  });
};

const validateFields = (
  body,
  allowedFields
) => {
  const fields =
    Object.keys(body || {});

  const invalidField =
    fields.find(
      (field) =>
        !allowedFields.includes(field)
    );

  if (invalidField) {
    throw new ApiError(
      400,
      `Unexpected field: ${invalidField}`,
      "INVALID_MEDIA_FIELD"
    );
  }
};

export const checkMediaUploadAccess =
  asyncHandler(
    async (req, res, next) => {
      await authorizeMediaUpload({
        sellerId: req.user._id,

        productId: req.params.id,

        variantId:
          req.params.variantId,

        mediaId:
          req.params.mediaId,
      });

      next();
    }
  );


export const getMedia =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getProductMedia(
          req.user._id,
          req.params.id
        ),

        "Product media retrieved"
      );
    }
  );


export const uploadImages =
  asyncHandler(
    async (req, res) => {
      validateFields(
        req.body,
        []
      );

      respond(
        res,

        await addProductImages(
          req.user._id,
          req.params.id,
          req.files
        ),

        "Product images uploaded successfully",

        201
      );
    }
  );


export const reorderImages =
  asyncHandler(
    async (req, res) => {
      validateFields(
        req.body,
        ["mediaIds"]
      );

      respond(
        res,

        await reorderProductImages(
          req.user._id,
          req.params.id,
          req.body?.mediaIds
        ),

        "Product images reordered"
      );
    }
  );


export const setPrimaryImage =
  asyncHandler(
    async (req, res) => {
      validateFields(
        req.body,
        []
      );

      respond(
        res,

        await setPrimaryProductImage(
          req.user._id,
          req.params.id,
          req.params.mediaId
        ),

        "Primary image updated"
      );
    }
  );


export const replaceImage =
  asyncHandler(
    async (req, res) => {
      validateFields(
        req.body,
        ["alt"]
      );

      respond(
        res,

        await replaceProductImage(
          req.user._id,
          req.params.id,
          req.params.mediaId,
          req.file,
          req.body?.alt
        ),

        "Product image replaced"
      );
    }
  );


export const removeImage =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await deleteProductImage(
          req.user._id,
          req.params.id,
          req.params.mediaId
        ),

        "Product image deleted"
      );
    }
  );


export const uploadVariantImage =
  asyncHandler(
    async (req, res) => {
      validateFields(
        req.body,
        []
      );

      respond(
        res,

        await saveVariantImage(
          req.user._id,
          req.params.id,
          req.params.variantId,
          req.file
        ),

        "Variant image saved"
      );
    }
  );


export const removeVariantImage =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await deleteVariantImage(
          req.user._id,
          req.params.id,
          req.params.variantId
        ),

        "Variant image deleted"
      );
    }
  );
