import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import User from "../models/User.js";

import ApiError from "../utils/ApiError.js";

import {
  PRODUCT_STATUS,
  CURRENCY,
} from "../config/catalogConfig.js";

import {
  ROLES,
  ACCOUNT_STATUS,
} from "../config/authConfig.js";

import {
  validateCatalogQuery,
  validatePublicSlug,
  validateSmallListQuery,
} from "../validators/publicCatalogValidators.js";

const escapeRegex = (value) =>
  value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

const exactMatch = (value) =>
  new RegExp(
    `^${escapeRegex(value)}$`,
    "i"
  );

const productNotFound = () =>
  new ApiError(
    404,
    "Product not found",
    "PRODUCT_NOT_FOUND"
  );

const categoryNotFound = () =>
  new ApiError(
    404,
    "Category not found",
    "CATEGORY_NOT_FOUND"
  );

const taxonomyProjection = {
  _id: 1,
  name: 1,
  nameBn: 1,
  slug: 1,
  description: 1,
  "image.url": 1,
  isFeatured: 1,
  displayOrder: 1,
};

const publicMediaExpression = {
  $map: {
    input: {
      $sortArray: {
        input: {
          $ifNull: ["$media", []],
        },

        sortBy: {
          displayOrder: 1,
        },
      },
    },

    as: "item",

    in: {
      _id: "$$item._id",
      type: "$$item.type",
      url: "$$item.url",
      alt: "$$item.alt",
      displayOrder: "$$item.displayOrder",
      isPrimary: "$$item.isPrimary",
      width: "$$item.width",
      height: "$$item.height",
    },
  },
};

const variantProjection = {
  _id: 1,

  "color.name": 1,
  "color.hex": 1,

  size: 1,
  design: 1,

  "attributes.name": 1,
  "attributes.value": 1,

  mrp: 1,
  sellingPrice: 1,
  currency: 1,

  "image.url": 1,
  "image.width": 1,
  "image.height": 1,

  isDefault: 1,

  availableStock: 1,
  isInStock: 1,
  discountPercentage: 1,
};

const cardProjection = {
  _id: 1,

  name: 1,
  nameBn: 1,
  slug: 1,
  brand: 1,

  shortDescription: 1,
  fabric: 1,
  occasion: 1,

  category: "$publicCategory",
  subcategory: "$publicSubcategory",

  seller: "$publicSeller",

  primaryImage: 1,

  ratingAverage: 1,
  ratingCount: 1,
  soldCount: 1,

  isFeatured: 1,
  publishedAt: 1,

  summary: 1,
};

const detailProjection = {
  ...cardProjection,

  description: 1,
  condition: 1,

  careInstructions: 1,
  countryOfOrigin: 1,

  "specifications.name": 1,
  "specifications.value": 1,

  tags: 1,

  "returnPolicy.isReturnable": 1,
  "returnPolicy.returnDays": 1,

  media: publicMediaExpression,

  variants: 1,
};

const categoryLookup = () => [
  {
    $lookup: {
      from: Category.collection.name,

      localField: "category",
      foreignField: "_id",

      pipeline: [
        {
          $match: {
            isActive: true,
          },
        },
        {
          $project: {
            _id: 1,
            name: 1,
            nameBn: 1,
            slug: 1,
          },
        },
      ],

      as: "publicCategory",
    },
  },

  {
    $unwind: "$publicCategory",
  },
];

const subcategoryLookup = () => [
  {
    $lookup: {
      from: Subcategory.collection.name,

      localField: "subcategory",
      foreignField: "_id",

      let: {
        parentCategory: "$category",
      },

      pipeline: [
        {
          $match: {
            isActive: true,

            $expr: {
              $eq: [
                "$category",
                "$$parentCategory",
              ],
            },
          },
        },

        {
          $project: {
            _id: 1,
            name: 1,
            nameBn: 1,
            slug: 1,
          },
        },
      ],

      as: "publicSubcategory",
    },
  },

  {
    $unwind: "$publicSubcategory",
  },
];


const sellerLookup = () => [
  {
    $lookup: {
      from: User.collection.name,

      localField: "seller",
      foreignField: "_id",

      pipeline: [
        {
          $match: {
            role: ROLES.SELLER,

            accountStatus:
              ACCOUNT_STATUS.ACTIVE,

            isEmailVerified: true,
          },
        },

        {
          $project: {
            _id: 1,
            name: 1,
          },
        },
      ],

      as: "publicSeller",
    },
  },

  {
    $unwind: "$publicSeller",
  },
];


const variantLookup = () => [
  {
    $lookup: {
      from: ProductVariant.collection.name,

      localField: "_id",
      foreignField: "product",

      pipeline: [
        {
          $match: {
            isActive: true,
          },
        },

        {
          $set: {
            availableStock: {
              $max: [
                0,
                {
                  $subtract: [
                    "$stock",
                    {
                      $ifNull: [
                        "$reservedStock",
                        0,
                      ],
                    },
                  ],
                },
              ],
            },

            discountPercentage: {
              $cond: [
                {
                  $gt: ["$mrp", 0],
                },

                {
                  $round: [
                    {
                      $multiply: [
                        {
                          $divide: [
                            {
                              $subtract: [
                                "$mrp",
                                "$sellingPrice",
                              ],
                            },
                            "$mrp",
                          ],
                        },
                        100,
                      ],
                    },
                    0,
                  ],
                },

                0,
              ],
            },
          },
        },

        {
          $set: {
            isInStock: {
              $gt: [
                "$availableStock",
                0,
              ],
            },
          },
        },

        {
          $sort: {
            isDefault: -1,
            sellingPrice: 1,
            _id: 1,
          },
        },

        {
          $project: variantProjection,
        },
      ],

      as: "variants",
    },
  },

  {
    $match: {
      "variants.0": {
        $exists: true,
      },
    },
  },
];

const buildVariantConditions = (
  filters
) => {
  const conditions = [];

  if (filters.color) {
    conditions.push({
      $regexMatch: {
        input: {
          $ifNull: [
            "$$variant.color.name",
            "",
          ],
        },

        regex:
          `^${escapeRegex(filters.color)}$`,

        options: "i",
      },
    });
  }

  if (filters.size) {
    conditions.push({
      $regexMatch: {
        input: {
          $ifNull: [
            "$$variant.size",
            "",
          ],
        },

        regex:
          `^${escapeRegex(filters.size)}$`,

        options: "i",
      },
    });
  }

  if (filters.minPrice !== null) {
    conditions.push({
      $gte: [
        "$$variant.sellingPrice",
        filters.minPrice,
      ],
    });
  }

  if (filters.maxPrice !== null) {
    conditions.push({
      $lte: [
        "$$variant.sellingPrice",
        filters.maxPrice,
      ],
    });
  }

  if (filters.inStock) {
    conditions.push({
      $gt: [
        "$$variant.availableStock",
        0,
      ],
    });
  }

  return conditions;
};

const summaryStages = (
  filters
) => {
  const conditions =
    buildVariantConditions(filters);

  return [
    {
      $set: {
        matchedVariants:
          conditions.length
            ? {
                $filter: {
                  input: "$variants",

                  as: "variant",

                  cond: {
                    $and: conditions,
                  },
                },
              }
            : "$variants",
      },
    },

    {
      $match: {
        "matchedVariants.0": {
          $exists: true,
        },
      },
    },

    {
      $set: {
        summary: {
          currency: CURRENCY,

          variantCount: {
            $size: "$variants",
          },

          matchingVariantCount: {
            $size: "$matchedVariants",
          },

          minPrice: {
            $min:
              "$matchedVariants.sellingPrice",
          },

          maxPrice: {
            $max:
              "$matchedVariants.sellingPrice",
          },

          maxDiscountPercentage: {
            $max:
              "$matchedVariants.discountPercentage",
          },

          isInStock: {
            $gt: [
              {
                $sum:
                  "$matchedVariants.availableStock",
              },
              0,
            ],
          },
        },

        primaryImage: {
          $let: {
            vars: {
              images: {
                $filter: {
                  input: publicMediaExpression,

                  as: "image",

                  cond: {
                    $eq: [
                      "$$image.type",
                      "image",
                    ],
                  },
                },
              },
            },

            in: {
              $ifNull: [
                {
                  $arrayElemAt: [
                    {
                      $filter: {
                        input: "$$images",

                        as: "image",

                        cond: {
                          $eq: [
                            "$$image.isPrimary",
                            true,
                          ],
                        },
                      },
                    },
                    0,
                  ],
                },

                {
                  $ifNull: [
                    {
                      $arrayElemAt: [
                        "$$images",
                        0,
                      ],
                    },
                    null,
                  ],
                },
              ],
            },
          },
        },
      },
    },
  ];
};


const buildPublicPipeline = (
  filters,
  extraMatch = {}
) => {
  const match = {
    ...extraMatch,

    status:
      PRODUCT_STATUS.APPROVED,

    isActive: true,

    publishedAt: {
      $type: "date",
      $lte: new Date(),
    },
  };

  if (filters.search) {
    match.$text = {
      $search: filters.search,
    };
  }

  if (filters.fabric) {
    match.fabric =
      exactMatch(filters.fabric);
  }

  if (filters.occasion) {
    match.occasion =
      exactMatch(filters.occasion);
  }

  if (filters.brand) {
    match.brand =
      exactMatch(filters.brand);
  }

  if (filters.featured) {
    match.isFeatured = true;
  }

  const pipeline = [
    {
      $match: match,
    },
  ];


  if (filters.search) {
    pipeline.push({
      $set: {
        searchScore: {
          $meta: "textScore",
        },
      },
    });
  }

  pipeline.push(
    ...categoryLookup(),
    ...subcategoryLookup()
  );

  if (filters.category) {
    pipeline.push({
      $match: {
        "publicCategory.slug":
          filters.category,
      },
    });
  }

  if (filters.subcategory) {
    pipeline.push({
      $match: {
        "publicSubcategory.slug":
          filters.subcategory,
      },
    });
  }

  pipeline.push(
    ...sellerLookup(),
    ...variantLookup(),
    ...summaryStages(filters)
  );

  return pipeline;
};

const getSort = (sort) => {
  switch (sort) {
    case "price-asc":
      return {
        "summary.minPrice": 1,
        _id: 1,
      };

    case "price-desc":
      return {
        "summary.minPrice": -1,
        _id: 1,
      };

    case "popular":
      return {
        soldCount: -1,
        ratingCount: -1,
        _id: 1,
      };

    case "rating":
      return {
        ratingAverage: -1,
        ratingCount: -1,
        _id: 1,
      };

    case "discount":
      return {
        "summary.maxDiscountPercentage": -1,
        _id: 1,
      };

    case "relevance":
      return {
        searchScore: -1,
        publishedAt: -1,
        _id: 1,
      };

    default:
      return {
        publishedAt: -1,
        _id: -1,
      };
  }
};

const aggregateProducts = (
  pipeline
) =>
  Product.aggregate(pipeline)
    .allowDiskUse(true)
    .option({
      maxTimeMS: 15000,
    });

export const getPublicCategories =
  async () => {
    return Category.aggregate([
      {
        $match: {
          isActive: true,
        },
      },

      {
        $sort: {
          displayOrder: 1,
          name: 1,
          _id: 1,
        },
      },

      {
        $project: taxonomyProjection,
      },

      {
        $lookup: {
          from:
            Subcategory.collection.name,

          localField: "_id",
          foreignField: "category",

          pipeline: [
            {
              $match: {
                isActive: true,
              },
            },

            {
              $sort: {
                displayOrder: 1,
                name: 1,
                _id: 1,
              },
            },

            {
              $project:
                taxonomyProjection,
            },
          ],

          as: "subcategories",
        },
      },
    ]).option({
      maxTimeMS: 15000,
    });
  };

export const getPublicCategory =
  async (rawSlug) => {
    const slug =
      validatePublicSlug(
        rawSlug,
        "Category",
        160
      );

    const category =
      await Category.findOne({
        slug,
        isActive: true,
      })
        .select(taxonomyProjection)
        .lean();

    if (!category) {
      throw categoryNotFound();
    }

    const subcategories =
      await Subcategory.find({
        category: category._id,
        isActive: true,
      })
        .select(taxonomyProjection)
        .sort({
          displayOrder: 1,
          name: 1,
          _id: 1,
        })
        .lean();

    return {
      ...category,
      subcategories,
    };
  };

export const listPublicProducts =
  async (rawQuery = {}) => {
    const filters =
      validateCatalogQuery(rawQuery);

    const pipeline =
      buildPublicPipeline(filters);

    pipeline.push({
      $facet: {
        products: [
          {
            $sort:
              getSort(filters.sort),
          },

          {
            $skip:
              (filters.page - 1) *
              filters.limit,
          },

          {
            $limit: filters.limit,
          },

          {
            $project: cardProjection,
          },
        ],

        metadata: [
          {
            $count: "total",
          },
        ],
      },
    });

    const [result] =
      await aggregateProducts(pipeline);

    const total =
      result?.metadata?.[0]?.total || 0;

    const totalPages = Math.ceil(
      total / filters.limit
    );

    return {
      products:
        result?.products || [],

      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages,

        hasNextPage:
          filters.page < totalPages,

        hasPreviousPage:
          filters.page > 1,
      },
    };
  };


export const getPublicProduct =
  async (rawSlug) => {
    const slug =
      validatePublicSlug(
        rawSlug,
        "Product"
      );

    const filters =
      validateCatalogQuery();

    const pipeline =
      buildPublicPipeline(
        filters,
        { slug }
      );

    pipeline.push(
      {
        $limit: 1,
      },

      {
        $project: detailProjection,
      }
    );

    const [product] =
      await aggregateProducts(pipeline);

    if (!product) {
      throw productNotFound();
    }

    return product;
  };


export const getPublicVariants =
  async (slug) => {
    const product =
      await getPublicProduct(slug);

    return {
      productId: product._id,

      slug: product.slug,

      variants: product.variants,
    };
  };


export const getFeaturedProducts =
  async (rawQuery = {}) => {
    const { limit } =
      validateSmallListQuery(
        rawQuery,
        8
      );

    const result =
      await listPublicProducts({
        featured: "true",
        sort: "newest",
        page: "1",
        limit: String(limit),
      });

    return result.products;
  };


export const getRelatedProducts =
  async (slug, rawQuery = {}) => {
    const { limit } =
      validateSmallListQuery(
        rawQuery,
        8
      );

    const product =
      await getPublicProduct(slug);

    const filters =
      validateCatalogQuery();

    const pipeline =
      buildPublicPipeline(
        filters,

        {
          _id: {
            $ne: product._id,
          },

          category:
            product.category._id,
        }
      );

    pipeline.push(
      {
        $set: {
          relatedScore: {
            $cond: [
              {
                $eq: [
                  "$subcategory",
                  product.subcategory._id,
                ],
              },
              1,
              0,
            ],
          },
        },
      },

      {
        $sort: {
          relatedScore: -1,
          soldCount: -1,
          publishedAt: -1,
          _id: 1,
        },
      },

      {
        $limit: limit,
      },

      {
        $project: cardProjection,
      }
    );

    return aggregateProducts(pipeline);
  };


const valueFacet = (field) => [
  {
    $match: {
      [field]: {
        $type: "string",
        $ne: "",
      },
    },
  },

  {
    $group: {
      _id: {
        $toLower: `$${field}`,
      },

      value: {
        $min: `$${field}`,
      },
    },
  },

  {
    $sort: {
      _id: 1,
    },
  },

  {
    $limit: 200,
  },

  {
    $project: {
      _id: 0,
      value: 1,
    },
  },
];

export const getPublicFilters =
  async (rawQuery = {}) => {
    for (
      const key of Object.keys(rawQuery)
    ) {
      if (
        !["category", "subcategory"]
          .includes(key)
      ) {
        throw new ApiError(
          400,
          `Unsupported filter parameter: ${key}`,
          "INVALID_CATALOG_QUERY"
        );
      }
    }

    const filters =
      validateCatalogQuery(rawQuery);

    const pipeline =
      buildPublicPipeline(filters);

    pipeline.push({
      $facet: {
        fabrics:
          valueFacet("fabric"),

        occasions:
          valueFacet("occasion"),

        brands:
          valueFacet("brand"),

        colors: [
          {
            $unwind: "$variants",
          },

          ...valueFacet(
            "variants.color.name"
          ),
        ],

        sizes: [
          {
            $unwind: "$variants",
          },

          ...valueFacet(
            "variants.size"
          ),
        ],

        prices: [
          {
            $group: {
              _id: null,

              min: {
                $min:
                  "$summary.minPrice",
              },

              max: {
                $max:
                  "$summary.maxPrice",
              },
            },
          },
        ],
      },
    });

    const [result] =
      await aggregateProducts(pipeline);

    const values = (items) =>
      (items || []).map(
        (item) => item.value
      );

    return {
      fabrics:
        values(result?.fabrics),

      occasions:
        values(result?.occasions),

      brands:
        values(result?.brands),

      colors:
        values(result?.colors),

      sizes:
        values(result?.sizes),

      priceRange: {
        min:
          result?.prices?.[0]?.min ??
          null,

        max:
          result?.prices?.[0]?.max ??
          null,

        currency: CURRENCY,
      },
    };
  };
