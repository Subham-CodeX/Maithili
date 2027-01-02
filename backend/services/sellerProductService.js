import mongoose from "mongoose";

import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";

import ApiError from "../utils/ApiError.js";

import {
  PRODUCT_STATUS,
  CATALOG_LIMITS,
} from "../config/catalogConfig.js";

import {
  assertValidId,
  getOwnedProduct,
  getProductSummary,
  validateProductForSubmission,
} from "./catalogService.js";

import {
  validateProductBody,
  validateVariantBody,
} from "../validators/sellerProductValidators.js";

import {
  validateSubmissionMedia,
} from "../validators/submissionMediaValidator.js";

import ProductModerationLog
  from "../models/ProductModerationLog.js";

const editableStatuses = [
  PRODUCT_STATUS.DRAFT,
  PRODUCT_STATUS.REJECTED,
];

const conflict = (message) => {
  throw new ApiError(
    409,
    message,
    "PRODUCT_CONFLICT"
  );
};

const assertEditable = (product) => {
  if (!editableStatuses.includes(product.status)) {
    conflict(
      "Product cannot be edited in its current status"
    );
  }
};

const transaction = async (callback) => {
  try {
    return await mongoose.connection.transaction(
      callback
    );
  } catch (error) {
    if (error.code === 11000) {
      conflict("Duplicate SKU or default variant");
    }

    if (error.name === "VersionError") {
      conflict(
        "Product changed. Refresh and try again."
      );
    }

    throw error;
  }
};

const lockCategorySelection = async (
  category,
  subcategory,
  session
) => {
  assertValidId(category, "Category");
  assertValidId(subcategory, "Subcategory");

  const parent = await Category.findOneAndUpdate(
    {
      _id: category,
      isActive: true,
    },
    {
      $inc: { __v: 1 },
    },
    {
      session,
      returnDocument: "after",
    }
  );

  if (!parent) {
    throw new ApiError(
      400,
      "Category is invalid or inactive",
      "INVALID_CATEGORY"
    );
  }

  const child = await Subcategory.findOneAndUpdate(
    {
      _id: subcategory,
      category,
      isActive: true,
    },
    {
      $inc: { __v: 1 },
    },
    {
      session,
      returnDocument: "after",
    }
  );

  if (!child) {
    throw new ApiError(
      400,
      "Invalid or inactive subcategory",
      "INVALID_SUBCATEGORY"
    );
  }
};

const lockProduct = async (
  id,
  sellerId,
  session
) => {
  assertValidId(id, "Product");

  const product = await Product.findOneAndUpdate(
    {
      _id: id,
      seller: sellerId,
    },
    {
      $inc: { __v: 1 },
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

export const getSellerCatalog = async () => {
  const categories = await Category.find({
    isActive: true,
  })
    .select("name nameBn slug")
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  const subcategories = await Subcategory.find({
    isActive: true,

    category: {
      $in: categories.map((item) => item._id),
    },
  })
    .select("name nameBn slug category")
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  return {
    categories,
    subcategories,
  };
};

export const getSellerProductStats = async (
  sellerId
) => {
  const sellerObjectId =
    new mongoose.Types.ObjectId(sellerId);

  const statuses = await Product.aggregate([
    {
      $match: {
        seller: sellerObjectId,
      },
    },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);

  const counts = Object.fromEntries(
    statuses.map((item) => [
      item._id,
      item.count,
    ])
  );

  const inventory = await ProductVariant.aggregate([
    {
      $match: {
        isActive: true,
      },
    },
    {
      $lookup: {
        from: Product.collection.name,
        localField: "product",
        foreignField: "_id",
        as: "ownerProduct",
      },
    },
    {
      $unwind: "$ownerProduct",
    },
    {
      $match: {
        "ownerProduct.seller": sellerObjectId,

        "ownerProduct.status": {
          $ne: PRODUCT_STATUS.ARCHIVED,
        },
      },
    },
    {
      $addFields: {
        available: {
          $subtract: [
            "$stock",
            "$reservedStock",
          ],
        },
      },
    },
    {
      $group: {
        _id: null,

        totalStock: {
          $sum: "$stock",
        },

        availableStock: {
          $sum: "$available",
        },

        lowStockVariants: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: ["$available", 0] },

                  {
                    $lte: [
                      "$available",
                      "$lowStockThreshold",
                    ],
                  },
                ],
              },
              1,
              0,
            ],
          },
        },

        outOfStockVariants: {
          $sum: {
            $cond: [
              { $eq: ["$available", 0] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const stock = inventory[0] || {};

  return {
    totalProducts: statuses.reduce(
      (total, item) => total + item.count,
      0
    ),

    draft: counts.draft || 0,
    pending: counts.pending || 0,
    approved: counts.approved || 0,
    rejected: counts.rejected || 0,
    archived: counts.archived || 0,

    totalStock: stock.totalStock || 0,
    availableStock: stock.availableStock || 0,
    lowStockVariants: stock.lowStockVariants || 0,
    outOfStockVariants: stock.outOfStockVariants || 0,
  };
};

export const listSellerProducts = async (
  sellerId,
  query
) => {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 10000 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new ApiError(
      400,
      "Invalid pagination"
    );
  }

  const filter = {
    seller: sellerId,
  };

  if (query.status && query.status !== "all") {
    if (
      !Object.values(PRODUCT_STATUS)
        .includes(query.status)
    ) {
      throw new ApiError(
        400,
        "Invalid product status"
      );
    }

    filter.status = query.status;
  }

  if (query.search !== undefined) {
    if (
      typeof query.search !== "string" ||
      query.search.length > 100
    ) {
      throw new ApiError(
        400,
        "Invalid search"
      );
    }

    const search = query.search.trim();

    if (search) {
      const escaped = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const regex = new RegExp(escaped, "i");

      filter.$or = [
        { name: regex },
        { nameBn: regex },
        { brand: regex },
      ];
    }
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name nameBn")
      .populate("subcategory", "name nameBn")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter),
  ]);

  const items = await Promise.all(
    products.map(async (product) => ({
      ...product,

      summary: await getProductSummary(
        product._id
      ),
    }))
  );

  return {
    items,

    pagination: {
      page,
      limit,
      total,

      totalPages: Math.max(
        1,
        Math.ceil(total / limit)
      ),
    },
  };
};


export const getSellerProduct = async (
  sellerId,
  id
) => {
  const product = await getOwnedProduct({
    productId: id,
    sellerId,
  });

  const variants = await ProductVariant.find({
    product: product._id,
  }).sort({
    isDefault: -1,
    createdAt: 1,
  });

  return {
    product,
    variants,

    summary: await getProductSummary(
      product._id
    ),
  };
};

export const getSellerModerationHistory =
  async (
    sellerId,
    productId,
    rawQuery = {}
  ) => {
    const product =
      await getOwnedProduct({
        productId,
        sellerId,
      });

    const parsePositiveInteger = (
      value,
      fallback,
      max
    ) => {
      if (value === undefined) {
        return fallback;
      }

      if (
        typeof value !== "string" &&
        typeof value !== "number"
      ) {
        throw new ApiError(
          400,
          "Invalid pagination value",
          "INVALID_PAGINATION"
        );
      }

      if (!/^\d+$/.test(String(value))) {
        throw new ApiError(
          400,
          "Invalid pagination value",
          "INVALID_PAGINATION"
        );
      }

      const parsed = Number(value);

      if (
        !Number.isSafeInteger(parsed) ||
        parsed < 1 ||
        parsed > max
      ) {
        throw new ApiError(
          400,
          "Pagination value is out of range",
          "INVALID_PAGINATION"
        );
      }

      return parsed;
    };

    const page =
      parsePositiveInteger(
        rawQuery.page,
        1,
        10000
      );

    const limit =
      parsePositiveInteger(
        rawQuery.limit,
        10,
        50
      );

    const filter = {
      product: product._id,

      seller: sellerId,
    };

    const [history, total] =
      await Promise.all([
        ProductModerationLog.find(
          filter
        )
          .select(
            "action reason previousStatus " +
            "newStatus submittedAt createdAt " +
            "productName"
          )
          .sort({
            createdAt: -1,
            _id: -1,
          })
          .skip(
            (page - 1) * limit
          )
          .limit(limit)
          .lean(),

        ProductModerationLog.countDocuments(
          filter
        ),
      ]);

    return {
      history,

      pagination: {
        page,
        limit,
        total,

        totalPages: Math.ceil(
          total / limit
        ),
      },
    };
  };



export const createSellerProduct = async (
  sellerId,
  body
) => {
  const data = validateProductBody(body);

  return transaction(async (session) => {
    await lockCategorySelection(
      data.category,
      data.subcategory,
      session
    );

    const product = new Product({
      ...data,

      seller: sellerId,

      status: PRODUCT_STATUS.DRAFT,
    });

    await product.save({ session });

    return product;
  });
};


export const updateSellerProduct = async (
  sellerId,
  id,
  body
) => {
  const data = validateProductBody(
    body,
    true
  );

  return transaction(async (session) => {
    const product = await lockProduct(
      id,
      sellerId,
      session
    );

    const category =
      data.category ?? product.category;

    const subcategory =
      data.subcategory ?? product.subcategory;

    await lockCategorySelection(
      category,
      subcategory,
      session
    );

    Object.assign(product, data);

    await product.save({ session });

    return product;
  });
};


export const deleteSellerProduct = async (
  sellerId,
  id
) => {
  return transaction(async (session) => {
    const product = await lockProduct(
      id,
      sellerId,
      session
    );

    if (
      product.status !== PRODUCT_STATUS.DRAFT
    ) {
      conflict("Only draft products can be deleted");
    }

    if (
      product.soldCount > 0 ||
      product.submittedAt ||
      product.publishedAt ||
      product.media.length > 0
    ) {
      conflict(
        "This product is not eligible for permanent deletion"
      );
    }

    const protectedVariant =
      await ProductVariant.exists({
        product: product._id,

        $or: [
          { reservedStock: { $gt: 0 } },

          {
            "image.url": {
              $exists: true,
              $ne: "",
            },
          },
        ],
      }).session(session);

    if (protectedVariant) {
      conflict(
        "Product has reserved stock or attached media"
      );
    }

    await ProductVariant.deleteMany(
      { product: product._id },
      { session }
    );

    await Product.deleteOne(
      {
        _id: product._id,
        seller: sellerId,
      },
      { session }
    );

    return true;
  });
};


export const createSellerVariant = async (
  sellerId,
  productId,
  body
) => {
  const data = validateVariantBody(body);

  return transaction(async (session) => {
    const product = await lockProduct(
      productId,
      sellerId,
      session
    );

    const count =
      await ProductVariant.countDocuments({
        product: product._id,
      }).session(session);

    if (count >= CATALOG_LIMITS.MAX_VARIANTS) {
      conflict("Maximum 50 variants allowed");
    }

    const isDefault =
      data.isDefault ?? (count === 0);

    if (
      isDefault &&
      data.isActive === false
    ) {
      conflict(
        "Default variant must be active"
      );
    }

    if (isDefault) {
      await ProductVariant.updateMany(
        {
          product: product._id,
          isDefault: true,
        },
        {
          $set: { isDefault: false },
          $inc: { __v: 1 },
        },
        { session }
      );
    }

    const variant = new ProductVariant({
      ...data,

      product: product._id,

      isDefault,

      reservedStock: 0,
    });

    await variant.save({ session });

    return variant;
  });
};


export const updateSellerVariant = async (
  sellerId,
  productId,
  variantId,
  body
) => {
  assertValidId(variantId, "Variant");

  const data = validateVariantBody(
    body,
    true
  );

  return transaction(async (session) => {
    const product = await lockProduct(
      productId,
      sellerId,
      session
    );

    const variant = await ProductVariant.findOne({
      _id: variantId,
      product: product._id,
    }).session(session);

    if (!variant) {
      throw new ApiError(
        404,
        "Variant not found"
      );
    }

    const nextStock =
      data.stock ?? variant.stock;

    const nextDefault =
      data.isDefault ?? variant.isDefault;

    const nextActive =
      data.isActive ?? variant.isActive;

    if (nextStock < variant.reservedStock) {
      conflict(
        "Stock cannot be below reserved stock"
      );
    }

    if (
      !nextActive &&
      variant.reservedStock > 0
    ) {
      conflict(
        "Cannot deactivate reserved inventory"
      );
    }

    if (nextDefault && !nextActive) {
      conflict(
        "Default variant must be active"
      );
    }

    if (nextDefault) {
      await ProductVariant.updateMany(
        {
          product: product._id,

          _id: { $ne: variant._id },

          isDefault: true,
        },
        {
          $set: { isDefault: false },
          $inc: { __v: 1 },
        },
        { session }
      );
    }

    Object.assign(variant, data);

    if (
      Object.prototype.hasOwnProperty.call(
        data,
        "sku"
      )
    ) {
      variant.set("sku", data.sku);
    }

    await variant.save({ session });

    return variant;
  });
};

export const deleteSellerVariant = async (
  sellerId,
  productId,
  variantId
) => {
  assertValidId(variantId, "Variant");

  return transaction(async (session) => {
    const product = await lockProduct(
      productId,
      sellerId,
      session
    );

    if (
      product.status !== PRODUCT_STATUS.DRAFT ||
      product.submittedAt
    ) {
      conflict(
        "Only variants of unsubmitted drafts can be deleted"
      );
    }

    const variant = await ProductVariant.findOne({
      _id: variantId,
      product: product._id,
    }).session(session);

    if (!variant) {
      throw new ApiError(
        404,
        "Variant not found"
      );
    }

    if (
      variant.reservedStock > 0 ||
      variant.image?.url
    ) {
      conflict(
        "Variant has reserved stock or attached media"
      );
    }

    await variant.deleteOne({ session });

    if (variant.isDefault) {
      await ProductVariant.findOneAndUpdate(
        {
          product: product._id,
          isActive: true,
        },
        {
          $set: { isDefault: true },
          $inc: { __v: 1 },
        },
        {
          session,
          sort: { createdAt: 1 },
        }
      );
    }

    return true;
  });
};

export const submitSellerProduct =
  async (
    sellerId,
    id
  ) => {
    return transaction(
      async (session) => {
        const product =
          await lockProduct(
            id,
            sellerId,
            session
          );

        await lockCategorySelection(
          product.category,
          product.subcategory,
          session
        );

        product.$session(session);

        await product.validate();

        await validateProductForSubmission(
          product,
          session
        );

        const variants =
          await ProductVariant.find({
            product: product._id,
          }).session(session);

        validateSubmissionMedia(
          product,
          variants
        );


        product.status =
          PRODUCT_STATUS.PENDING;

        product.submittedAt =
          new Date();

        product.reviewedAt = null;

        product.reviewedBy = null;

        product.rejectionReason = "";

        product.publishedAt = null;

        product.isFeatured = false;

        await product.save({
          session,
        });

        return product;
      }
    );
  };
