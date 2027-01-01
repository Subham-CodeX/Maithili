import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";

import {
  validateObjectId,
  validateCatalogBody,
  validateCatalogQuery,
} from "../validators/categoryValidators.js";

const escapeRegex = (value) =>
  value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

const getModel = (isSubcategory) =>
  isSubcategory
    ? Subcategory
    : Category;

const handleDatabaseError = (error) => {
  if (error.code === 11000) {
    throw new ApiError(
      409,
      "A category or subcategory with this slug already exists",
      "DUPLICATE_CATALOG_SLUG"
    );
  }

  if (error.name === "VersionError") {
    throw new ApiError(
      409,
      "This record was recently modified. Refresh and try again.",
      "CATALOG_VERSION_CONFLICT"
    );
  }

  throw error;
};

export const getCatalogStats = async () => {
  const [
    totalCategories,
    activeCategories,
    featuredCategories,
    totalSubcategories,
    activeSubcategories,
  ] = await Promise.all([
    Category.countDocuments(),

    Category.countDocuments({
      isActive: true,
    }),

    Category.countDocuments({
      isActive: true,
      isFeatured: true,
    }),

    Subcategory.countDocuments(),

    Subcategory.countDocuments({
      isActive: true,
    }),
  ]);

  return {
    totalCategories,

    activeCategories,

    inactiveCategories:
      totalCategories - activeCategories,

    featuredCategories,

    totalSubcategories,

    activeSubcategories,

    inactiveSubcategories:
      totalSubcategories - activeSubcategories,
  };
};

export const listCatalogItems = async (
  query,
  isSubcategory = false
) => {
  const Model = getModel(isSubcategory);

  const {
    page,
    limit,
    search,
    status,
    category,
  } = validateCatalogQuery(query);

  const filter = {};

  if (search) {
    const regex = new RegExp(
      escapeRegex(search),
      "i"
    );

    filter.$or = [
      { name: regex },
      { nameBn: regex },
      { slug: regex },
    ];
  }

  if (status === "active") {
    filter.isActive = true;
  }

  if (status === "inactive") {
    filter.isActive = false;
  }

  if (status === "featured") {
    filter.isFeatured = true;
    filter.isActive = true;
  }

  if (isSubcategory && category) {
    filter.category = category;
  }

  const skip = (page - 1) * limit;

  let itemsQuery = Model.find(filter)
    .sort({
      displayOrder: 1,
      name: 1,
      _id: 1,
    })
    .skip(skip)
    .limit(limit);

  if (isSubcategory) {
    itemsQuery = itemsQuery.populate(
      "category",
      "name nameBn slug isActive"
    );
  }

  const [items, total] =
    await Promise.all([
      itemsQuery.lean(),
      Model.countDocuments(filter),
    ]);

  if (!isSubcategory && items.length) {
    const counts =
      await Subcategory.aggregate([
        {
          $match: {
            category: {
              $in: items.map(
                (item) => item._id
              ),
            },
          },
        },
        {
          $group: {
            _id: "$category",
            count: {
              $sum: 1,
            },
          },
        },
      ]);

    const countMap = new Map(
      counts.map((item) => [
        String(item._id),
        item.count,
      ])
    );

    for (const item of items) {
      item.subcategoryCount =
        countMap.get(
          String(item._id)
        ) || 0;
    }
  }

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

export const getCatalogItem = async (
  id,
  isSubcategory = false
) => {
  validateObjectId(id);

  const Model = getModel(isSubcategory);

  let query = Model.findById(id);

  if (isSubcategory) {
    query = query.populate(
      "category",
      "name nameBn slug isActive"
    );
  }

  const item = await query;

  if (!item) {
    throw new ApiError(
      404,
      "Catalog item not found",
      "CATALOG_ITEM_NOT_FOUND"
    );
  }

  return item;
};

export const createCatalogItem = async ({
  body,
  adminId,
  isSubcategory = false,
}) => {
  const Model = getModel(isSubcategory);

  const data = validateCatalogBody(
    body,
    {
      isSubcategory,
      isUpdate: false,
    }
  );

  if (isSubcategory) {
    const parent = await Category.findById(
      data.category
    );

    if (!parent) {
      throw new ApiError(
        404,
        "Parent category not found",
        "CATEGORY_NOT_FOUND"
      );
    }

    if (
      !parent.isActive &&
      data.isActive !== false
    ) {
      throw new ApiError(
        409,
        "Cannot create an active subcategory under an inactive category",
        "PARENT_CATEGORY_INACTIVE"
      );
    }
  }

  try {
    return await Model.create({
      ...data,

      createdBy: adminId,

      updatedBy: adminId,
    });
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const updateCatalogItem = async ({
  id,
  body,
  adminId,
  isSubcategory = false,
}) => {
  validateObjectId(id);

  const Model = getModel(isSubcategory);

  const data = validateCatalogBody(
    body,
    {
      isSubcategory,
      isUpdate: true,
    }
  );

  const item = await Model.findById(id);

  if (!item) {
    throw new ApiError(
      404,
      "Catalog item not found",
      "CATALOG_ITEM_NOT_FOUND"
    );
  }

  if (
    isSubcategory &&
    data.isActive === true
  ) {
    const parent = await Category.exists({
      _id: item.category,
      isActive: true,
    });

    if (!parent) {
      throw new ApiError(
        409,
        "Activate the parent category first",
        "PARENT_CATEGORY_INACTIVE"
      );
    }
  }

  Object.assign(item, data);

  item.updatedBy = adminId;

  try {
    await item.save();

    return item;
  } catch (error) {
    handleDatabaseError(error);
  }
};

export const deleteCatalogItem = async ({
  id,
  adminId,
  isSubcategory = false,
}) => {
  validateObjectId(id);

  const Model = getModel(isSubcategory);

  const item = await Model.findById(id);

  if (!item) {
    throw new ApiError(
      404,
      "Catalog item not found",
      "CATALOG_ITEM_NOT_FOUND"
    );
  }

  if (item.isActive) {
    throw new ApiError(
      409,
      "Deactivate this item before deleting it",
      "CATALOG_ITEM_ACTIVE"
    );
  }

  if (!isSubcategory) {
    const hasSubcategories =
      await Subcategory.exists({
        category: id,
      });

    if (hasSubcategories) {
      throw new ApiError(
        409,
        "Remove the associated subcategories before deleting this category",
        "CATEGORY_HAS_SUBCATEGORIES"
      );
    }
  }

  const hasProducts = await Product.exists(
    isSubcategory
      ? { subcategory: id }
      : { category: id }
  );

  if (hasProducts) {
    throw new ApiError(
      409,
      "This item is referenced by products and cannot be deleted",
      "CATALOG_ITEM_IN_USE"
    );
  }

  const result = await Model.deleteOne({
    _id: item._id,
    isActive: false,
    __v: item.__v,
  });

  if (result.deletedCount !== 1) {
    throw new ApiError(
      409,
      "Catalog item changed. Refresh and try again.",
      "CATALOG_VERSION_CONFLICT"
    );
  }

  console.info("Catalog item deleted", {
    itemId: id,
    adminId: String(adminId),
    type: isSubcategory
      ? "subcategory"
      : "category",
  });

  return true;
};