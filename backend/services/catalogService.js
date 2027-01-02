import mongoose from "mongoose";

import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

import {
  ROLES,
  ACCOUNT_STATUS,
} from "../config/authConfig.js";

import {
  PRODUCT_STATUS,
  CATALOG_LIMITS,
  MEDIA_TYPE,
} from "../config/catalogConfig.js";


export const assertValidId = (
  id,

  field = "Resource"
) => {
  if (
    typeof id !== "string" &&
    !(id instanceof mongoose.Types.ObjectId)
  ) {
    throw new ApiError(
      400,

      `${field} identifier is invalid`,

      "INVALID_RESOURCE_ID"
    );
  }

  if (!/^[a-fA-F0-9]{24}$/.test(String(id))) {
    throw new ApiError(
      400,

      `${field} identifier is invalid`,

      "INVALID_RESOURCE_ID"
    );
  }
};


export const validateCategorySelection =
  async ({
    categoryId,
    subcategoryId,
    session = null,
  }) => {
    assertValidId(
      categoryId,
      "Category"
    );

    assertValidId(
      subcategoryId,
      "Subcategory"
    );

    const category =
      await Category.findOne({
        _id: categoryId,
        isActive: true,
      }).session(session);

    if (!category) {
      throw new ApiError(
        400,
        "Category is invalid or inactive",
        "INVALID_CATEGORY"
      );
    }

    const subcategory =
      await Subcategory.findOne({
        _id: subcategoryId,
        category: categoryId,
        isActive: true,
      }).session(session);

    if (!subcategory) {
      throw new ApiError(
        400,
        "Subcategory is invalid, inactive or does not belong to this category",
        "INVALID_SUBCATEGORY"
      );
    }

    return {
      category,
      subcategory,
    };
  };


export const getOwnedProduct =
  async ({
    productId,

    sellerId,
  }) => {
    assertValidId(
      productId,

      "Product"
    );

    assertValidId(
      sellerId,

      "Seller"
    );

    const product = await Product.findOne({
      _id: productId,

      seller: sellerId,
    });

    if (!product) {
      throw new ApiError(
        404,

        "Product not found",

        "PRODUCT_NOT_FOUND"
      );
    }

    return product;
  };


export const getOwnedVariant =
  async ({
    variantId,

    sellerId,
  }) => {
    assertValidId(
      variantId,

      "Variant"
    );

    const variant =
      await ProductVariant.findById(
        variantId
      );

    if (!variant) {
      throw new ApiError(
        404,

        "Product variant not found",

        "VARIANT_NOT_FOUND"
      );
    }

    const product =
      await getOwnedProduct({
        productId: variant.product,

        sellerId,
      });

    return {
      variant,

      product,
    };
  };

export const validateProductReadiness =
  async (
    product,
    session = null,
    allowedStatuses = [
      PRODUCT_STATUS.DRAFT,
      PRODUCT_STATUS.REJECTED,
    ]
  ) => {
        if (
      !allowedStatuses.includes(
        product.status
      )
    ) {
      throw new ApiError(
        409,
        "Product cannot be processed in its current state",
        "INVALID_PRODUCT_STATUS"
      );
    }

    if (!product.isActive) {
      throw new ApiError(
        400,
        "Product is inactive",
        "PRODUCT_INACTIVE"
      );
    }

    await validateCategorySelection({
      categoryId: product.category,
      subcategoryId: product.subcategory,
      session,
    });

    const seller = await User.exists({
      _id: product.seller,

      role: ROLES.SELLER,

      accountStatus:
        ACCOUNT_STATUS.ACTIVE,

      isEmailVerified: true,
    }).session(session);

    if (!seller) {
      throw new ApiError(
        403,
        "Seller account is not eligible",
        "SELLER_INELIGIBLE"
      );
    }

    const imageCount =
      product.media.filter(
        (item) =>
          item.type === MEDIA_TYPE.IMAGE
      ).length;

    if (imageCount < 1) {
      throw new ApiError(
        400,
        "Add at least one product image",
        "PRODUCT_IMAGE_REQUIRED"
      );
    }

    if (
      imageCount >
      CATALOG_LIMITS.MAX_IMAGES
    ) {
      throw new ApiError(
        400,
        "Maximum product image limit exceeded",
        "PRODUCT_IMAGE_LIMIT"
      );
    }

    const variants =
      await ProductVariant.find({
        product: product._id,
      }).session(session);

    if (
      variants.length >
      CATALOG_LIMITS.MAX_VARIANTS
    ) {
      throw new ApiError(
        400,
        "Maximum 50 variants allowed",
        "VARIANT_LIMIT_EXCEEDED"
      );
    }

    const activeVariants =
      variants.filter(
        (variant) => variant.isActive
      );

    if (!activeVariants.length) {
      throw new ApiError(
        400,
        "Add at least one active product variant",
        "PRODUCT_VARIANT_REQUIRED"
      );
    }

    const defaultVariants =
      variants.filter(
        (variant) => variant.isDefault
      );

    if (
      defaultVariants.length !== 1 ||
      !defaultVariants[0].isActive
    ) {
      throw new ApiError(
        400,
        "Select exactly one active default variant",
        "DEFAULT_VARIANT_REQUIRED"
      );
    }

    for (const variant of variants) {
      variant.$session(session);

      await variant.validate();
    }

    return true;
  };

export const validateProductForSubmission =
  async (
    product,
    session = null
  ) => {
    return validateProductReadiness(
      product,
      session,
      [
        PRODUCT_STATUS.DRAFT,
        PRODUCT_STATUS.REJECTED,
      ]
    );
  };

export const isProductPublic =
  async (product) => {
    if (
      !product ||

      product.status !==
        PRODUCT_STATUS.APPROVED ||

      !product.isActive ||

      !product.publishedAt ||

      new Date(product.publishedAt) >
        new Date()
    ) {
      return false;
    }

    const [
      category,

      subcategory,

      seller,

      variant,
    ] = await Promise.all([
      Category.exists({
        _id: product.category,

        isActive: true,
      }),

      Subcategory.exists({
        _id: product.subcategory,

        category: product.category,

        isActive: true,
      }),

      User.exists({
        _id: product.seller,

        role: ROLES.SELLER,

        accountStatus:
          ACCOUNT_STATUS.ACTIVE,

        isEmailVerified: true,
      }),

      ProductVariant.exists({
        product: product._id,

        isActive: true,
      }),
    ]);

    return Boolean(
      category &&
      subcategory &&
      seller &&
      variant
    );
  };


export const getProductSummary =
  async (productId) => {
    assertValidId(
      productId,

      "Product"
    );

    const variants =
      await ProductVariant.find({
        product: productId,

        isActive: true,
      });

    if (!variants.length) {
      return {
        variantCount: 0,
        minPrice: null,
        maxPrice: null,
        totalStock: 0,
        availableStock: 0,
        isInStock: false,
      };
    }

    const prices = variants.map(
      (variant) => variant.sellingPrice
    );

    const totalStock = variants.reduce(
      (total, variant) =>
        total + variant.stock,

      0
    );

    const availableStock =
      variants.reduce(
        (total, variant) =>
          total + variant.availableStock,

        0
      );

    return {
      variantCount: variants.length,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
      totalStock,
      availableStock,
      isInStock: availableStock > 0,
    };
  };