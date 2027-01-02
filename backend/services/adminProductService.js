import mongoose from "mongoose";

import Product
  from "../models/Product.js";

import ProductVariant
  from "../models/ProductVariant.js";

import ProductModerationLog
  from "../models/ProductModerationLog.js";

import Category
  from "../models/Category.js";

import Subcategory
  from "../models/Subcategory.js";

import User
  from "../models/User.js";

import ApiError
  from "../utils/ApiError.js";

import {
  PRODUCT_STATUS,
} from "../config/catalogConfig.js";

import {
  ROLES,
  ACCOUNT_STATUS,
} from "../config/authConfig.js";

import {
  assertValidId,
  validateProductReadiness,
} from "./catalogService.js";

import {
  validateSubmissionMedia,
} from "../validators/submissionMediaValidator.js";

import {
  validateModerationQuery,
  validateReviewBody,
  validateHistoryQuery,
} from "../validators/adminProductValidators.js";

const REVIEW_STATUSES = [
  PRODUCT_STATUS.PENDING,
  PRODUCT_STATUS.APPROVED,
  PRODUCT_STATUS.REJECTED,
];

const escapeRegex = (value) =>
  value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

const productNotFound = () =>
  new ApiError(
    404,
    "Submitted product not found",
    "PRODUCT_NOT_FOUND"
  );

const reviewConflict = () =>
  new ApiError(
    409,
    "Product has changed or has already been reviewed. Refresh before continuing.",
    "MODERATION_CONFLICT"
  );

const pagination = (
  total,
  page,
  limit
) => ({
  total,
  page,
  limit,

  totalPages: Math.ceil(
    total / limit
  ),
});

const populateProduct = (query) =>
  query
    .populate(
      "seller",
      "name email role accountStatus isEmailVerified"
    )
    .populate(
      "category",
      "name nameBn slug isActive"
    )
    .populate(
      "subcategory",
      "name nameBn slug category isActive"
    )
    .populate(
      "reviewedBy",
      "name email"
    );

const lockTaxonomy = async (
  product,
  session
) => {
  const category =
    await Category.findOneAndUpdate(
      {
        _id: product.category,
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

  if (!category) {
    throw new ApiError(
      400,
      "Product category is inactive or unavailable",
      "INVALID_CATEGORY"
    );
  }

  const subcategory =
    await Subcategory.findOneAndUpdate(
      {
        _id: product.subcategory,
        category: product.category,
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

  if (!subcategory) {
    throw new ApiError(
      400,
      "Product subcategory is inactive or unavailable",
      "INVALID_SUBCATEGORY"
    );
  }
};

const assertAdminEligible =
  async (adminId, session) => {
    const admin = await User.exists({
      _id: adminId,
      role: ROLES.ADMIN,
      accountStatus:
        ACCOUNT_STATUS.ACTIVE,
      isEmailVerified: true,
    }).session(session);

    if (!admin) {
      throw new ApiError(
        403,
        "Administrator is not eligible to review products",
        "ADMIN_INELIGIBLE"
      );
    }
  };

const getSummaries =
  async (productIds) => {
    if (!productIds.length) {
      return new Map();
    }

    const rows =
      await ProductVariant.aggregate([
        {
          $match: {
            product: {
              $in: productIds,
            },
            isActive: true,
          },
        },

        {
          $group: {
            _id: "$product",

            variantCount: {
              $sum: 1,
            },

            minPrice: {
              $min: "$sellingPrice",
            },

            maxPrice: {
              $max: "$sellingPrice",
            },

            totalStock: {
              $sum: "$stock",
            },

            availableStock: {
              $sum: {
                $max: [
                  0,
                  {
                    $subtract: [
                      "$stock",
                      "$reservedStock",
                    ],
                  },
                ],
              },
            },
          },
        },
      ]);

    return new Map(
      rows.map((row) => [
        String(row._id),

        {
          variantCount:
            row.variantCount,

          minPrice:
            row.minPrice,

          maxPrice:
            row.maxPrice,

          totalStock:
            row.totalStock,

          availableStock:
            row.availableStock,

          isInStock:
            row.availableStock > 0,
        },
      ])
    );
  };

const emptySummary = () => ({
  variantCount: 0,
  minPrice: null,
  maxPrice: null,
  totalStock: 0,
  availableStock: 0,
  isInStock: false,
});

export const getModerationStats =
  async () => {
    const rows =
      await Product.aggregate([
        {
          $match: {
            status: {
              $in: REVIEW_STATUSES,
            },
          },
        },

        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]);

    const stats = {
      pending: 0,
      approved: 0,
      rejected: 0,
      total: 0,
    };

    for (const row of rows) {
      stats[row._id] = row.count;
      stats.total += row.count;
    }

    return stats;
  };

export const listModerationProducts =
  async (rawQuery) => {
    const query =
      validateModerationQuery(
        rawQuery
      );

    const filter = {
      status:
        query.status === "all"
          ? { $in: REVIEW_STATUSES }
          : query.status,
    };

    if (query.seller) {
      filter.seller = query.seller;
    }

    if (query.category) {
      filter.category =
        query.category;
    }

    if (query.search) {
      const search = new RegExp(
        escapeRegex(query.search),
        "i"
      );

      filter.$or = [
        { name: search },
        { nameBn: search },
        { brand: search },
        { slug: search },
      ];
    }

    const sorts = {
      newest: {
        submittedAt: -1,
        _id: -1,
      },

      oldest: {
        submittedAt: 1,
        _id: 1,
      },

      "recently-reviewed": {
        reviewedAt: -1,
        _id: -1,
      },
    };

    const [products, total] =
      await Promise.all([
        populateProduct(
          Product.find(filter)
        )
          .select(
            "name nameBn slug brand seller category subcategory media status submittedAt reviewedAt reviewedBy rejectionReason publishedAt isActive isFeatured createdAt updatedAt __v"
          )
          .sort(sorts[query.sort])
          .skip(
            (query.page - 1) *
            query.limit
          )
          .limit(query.limit)
          .lean(),

        Product.countDocuments(
          filter
        ),
      ]);

    const summaries =
      await getSummaries(
        products.map(
          (product) => product._id
        )
      );

    return {
      products: products.map(
        (product) => ({
          ...product,

          summary:
            summaries.get(
              String(product._id)
            ) || emptySummary(),
        })
      ),

      pagination: pagination(
        total,
        query.page,
        query.limit
      ),
    };
  };

export const getModerationProduct =
  async (productId) => {
    assertValidId(
      productId,
      "Product"
    );

    const product =
      await populateProduct(
        Product.findOne({
          _id: productId,

          status: {
            $in: REVIEW_STATUSES,
          },
        })
      ).lean();

    if (!product) {
      throw productNotFound();
    }

    const [variants, summaries] =
      await Promise.all([
        ProductVariant.find({
          product: product._id,
        }).sort({
          isDefault: -1,
          createdAt: 1,
        }),

        getSummaries([
          product._id,
        ]),
      ]);

    return {
      product,

      variants,

      summary:
        summaries.get(
          String(product._id)
        ) || emptySummary(),

      canReview:
        product.status ===
        PRODUCT_STATUS.PENDING,

      expectedVersion:
        product.__v,
    };
  };

export const getModerationHistory =
  async (
    productId,
    rawQuery
  ) => {
    assertValidId(
      productId,
      "Product"
    );

    const query =
      validateHistoryQuery(
        rawQuery
      );

    const exists =
      await Product.exists({
        _id: productId,

        status: {
          $in: REVIEW_STATUSES,
        },
      });

    if (!exists) {
      throw productNotFound();
    }

    const filter = {
      product: productId,
    };

    const [history, total] =
      await Promise.all([
        ProductModerationLog.find(
          filter
        )
          .populate(
            "admin",
            "name email"
          )
          .sort({
            createdAt: -1,
            _id: -1,
          })
          .skip(
            (query.page - 1) *
            query.limit
          )
          .limit(query.limit)
          .lean(),

        ProductModerationLog
          .countDocuments(filter),
      ]);

    return {
      history,

      pagination: pagination(
        total,
        query.page,
        query.limit
      ),
    };
  };

const reviewProduct =
  async ({
    adminId,
    productId,
    action,
    body,
  }) => {
    assertValidId(
      productId,
      "Product"
    );

    assertValidId(
      adminId,
      "Administrator"
    );

    const {
      expectedVersion,
      reason,
    } = validateReviewBody(
      body,
      action
    );

    try {
      return await mongoose.connection
        .transaction(
          async (session) => {
            await assertAdminEligible(
              adminId,
              session
            );

            // Atomic version and status check.
            const product =
              await Product.findOneAndUpdate(
                {
                  _id: productId,

                  status:
                    PRODUCT_STATUS.PENDING,

                  __v: expectedVersion,
                },

                {
                  $inc: {
                    __v: 1,
                  },
                },

                {
                  session,

                  returnDocument:
                    "after",
                }
              );

            if (!product) {
              const exists =
                await Product.exists({
                  _id: productId,

                  status: {
                    $in: REVIEW_STATUSES,
                  },
                }).session(session);

              if (!exists) {
                throw productNotFound();
              }

              throw reviewConflict();
            }

            if (!product.submittedAt) {
              throw new ApiError(
                409,
                "Product has no valid submission date",
                "INVALID_SUBMISSION"
              );
            }

            product.$session(session);

            if (
              action ===
              PRODUCT_STATUS.APPROVED
            ) {
              // Revalidate dependencies
              // before publishing.
              await lockTaxonomy(
                product,
                session
              );

              await product.validate();

              await validateProductReadiness(
                product,
                session,
                [
                  PRODUCT_STATUS.PENDING,
                ]
              );

              const variants =
                await ProductVariant.find({
                  product: product._id,
                }).session(session);

              validateSubmissionMedia(
                product,
                variants
              );
            }

            const now = new Date();

            product.status = action;

            product.reviewedBy =
              adminId;

            product.reviewedAt = now;

            product.rejectionReason =
              action ===
                PRODUCT_STATUS.REJECTED
                ? reason
                : "";

            product.publishedAt =
              action ===
                PRODUCT_STATUS.APPROVED
                ? now
                : null;

            product.isFeatured = false;

            await product.save({
              session,
            });

            const [log] =
              await ProductModerationLog.create(
                [
                  {
                    product: product._id,

                    seller: product.seller,

                    admin: adminId,

                    action,

                    previousStatus:
                      PRODUCT_STATUS.PENDING,

                    newStatus: action,

                    reason,

                    submittedAt:
                      product.submittedAt,

                    productVersion:
                      expectedVersion,

                    productName:
                      product.name,
                  },
                ],

                {
                  session,
                }
              );

            return {
              product,

              moderationLog: log,
            };
          }
        );
    } catch (error) {
      if (
        error.name === "VersionError" ||
        error.code === 11000
      ) {
        throw reviewConflict();
      }

      throw error;
    }
  };

export const approveModerationProduct =
  async (
    adminId,
    productId,
    body
  ) =>
    reviewProduct({
      adminId,
      productId,

      action:
        PRODUCT_STATUS.APPROVED,

      body,
    });

export const rejectModerationProduct =
  async (
    adminId,
    productId,
    body
  ) =>
    reviewProduct({
      adminId,
      productId,

      action:
        PRODUCT_STATUS.REJECTED,

      body,
    });
