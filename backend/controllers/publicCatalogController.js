import asyncHandler from "../utils/asyncHandler.js";

import {
  getPublicCategories,
  getPublicCategory,
  listPublicProducts,
  getPublicProduct,
  getPublicVariants,
  getFeaturedProducts,
  getRelatedProducts,
  getPublicFilters,
} from "../services/publicCatalogService.js";

const respond = (
  res,
  data,
  message
) => {
  res.status(200).json({
    success: true,
    message,
    data,
  });
};

export const getCategories =
  asyncHandler(
    async (req, res) => {
      respond(
        res,
        await getPublicCategories(),
        "Categories retrieved"
      );
    }
  );

export const getCategory =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getPublicCategory(
          req.params.slug
        ),

        "Category retrieved"
      );
    }
  );

export const listProducts =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await listPublicProducts(
          req.query
        ),

        "Products retrieved"
      );
    }
  );

export const getProduct =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getPublicProduct(
          req.params.slug
        ),

        "Product retrieved"
      );
    }
  );

export const getVariants =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getPublicVariants(
          req.params.slug
        ),

        "Product variants retrieved"
      );
    }
  );

export const getFeatured =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getFeaturedProducts(
          req.query
        ),

        "Featured products retrieved"
      );
    }
  );

export const getRelated =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getRelatedProducts(
          req.params.slug,
          req.query
        ),

        "Related products retrieved"
      );
    }
  );

export const getFilters =
  asyncHandler(
    async (req, res) => {
      respond(
        res,

        await getPublicFilters(
          req.query
        ),

        "Catalog filters retrieved"
      );
    }
  );
