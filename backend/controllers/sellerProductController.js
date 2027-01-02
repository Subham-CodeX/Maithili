import asyncHandler from "../utils/asyncHandler.js";

import {
  getSellerCatalog,
  getSellerProductStats,
  listSellerProducts,
  getSellerProduct,
  createSellerProduct,
  updateSellerProduct,
  deleteSellerProduct,
  createSellerVariant,
  updateSellerVariant,
  deleteSellerVariant,
  submitSellerProduct,
  getSellerModerationHistory,
} from "../services/sellerProductService.js";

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

export const getCatalog = asyncHandler(
  async (req, res) => {
    respond(
      res,
      await getSellerCatalog(),
      "Catalog retrieved"
    );
  }
);

export const getStats = asyncHandler(
  async (req, res) => {
    respond(
      res,
      await getSellerProductStats(req.user._id),
      "Statistics retrieved"
    );
  }
);

export const listProducts = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await listSellerProducts(
        req.user._id,
        req.query
      ),

      "Products retrieved"
    );
  }
);

export const getProduct = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await getSellerProduct(
        req.user._id,
        req.params.id
      ),

      "Product retrieved"
    );
  }
);

export const createProduct = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await createSellerProduct(
        req.user._id,
        req.body
      ),

      "Draft product created successfully",

      201
    );
  }
);

export const updateProduct = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await updateSellerProduct(
        req.user._id,
        req.params.id,
        req.body
      ),

      "Product updated successfully"
    );
  }
);

export const deleteProduct = asyncHandler(
  async (req, res) => {
    await deleteSellerProduct(
      req.user._id,
      req.params.id
    );

    respond(
      res,
      null,
      "Product deleted successfully"
    );
  }
);

export const createVariant = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await createSellerVariant(
        req.user._id,
        req.params.id,
        req.body
      ),

      "Variant created successfully",

      201
    );
  }
);

export const updateVariant = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await updateSellerVariant(
        req.user._id,
        req.params.id,
        req.params.variantId,
        req.body
      ),

      "Variant updated successfully"
    );
  }
);

export const deleteVariant = asyncHandler(
  async (req, res) => {
    await deleteSellerVariant(
      req.user._id,
      req.params.id,
      req.params.variantId
    );

    respond(
      res,
      null,
      "Variant deleted successfully"
    );
  }
);

export const submitProduct = asyncHandler(
  async (req, res) => {
    respond(
      res,

      await submitSellerProduct(
        req.user._id,
        req.params.id
      ),

      "Product submitted for admin review"
    );
  }
);

export const getModerationHistory =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getSellerModerationHistory(
          req.user._id,
          req.params.id,
          req.query
        ),

        "Moderation history retrieved"
      );
    }
  );