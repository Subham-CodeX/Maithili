import asyncHandler from "../utils/asyncHandler.js";

import {
  getCatalogStats,
  listCatalogItems,
  getCatalogItem,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
} from "../services/categoryService.js";

export const getStats = asyncHandler(
  async (req, res) => {
    const stats = await getCatalogStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

const createControllers = (
  isSubcategory = false
) => {
  const resource = isSubcategory
    ? "Subcategory"
    : "Category";

  return {
    list: asyncHandler(
      async (req, res) => {
        const result =
          await listCatalogItems(
            req.query,
            isSubcategory
          );

        res.status(200).json({
          success: true,
          data: result,
        });
      }
    ),

    get: asyncHandler(
      async (req, res) => {
        const item =
          await getCatalogItem(
            req.params.id,
            isSubcategory
          );

        res.status(200).json({
          success: true,
          data: item,
        });
      }
    ),

    create: asyncHandler(
      async (req, res) => {
        const item =
          await createCatalogItem({
            body: req.body,
            adminId: req.user._id,
            isSubcategory,
          });

        res.status(201).json({
          success: true,

          message:
            `${resource} created successfully`,

          data: item,
        });
      }
    ),

    update: asyncHandler(
      async (req, res) => {
        const item =
          await updateCatalogItem({
            id: req.params.id,
            body: req.body,
            adminId: req.user._id,
            isSubcategory,
          });

        res.status(200).json({
          success: true,

          message:
            `${resource} updated successfully`,

          data: item,
        });
      }
    ),

    remove: asyncHandler(
      async (req, res) => {
        await deleteCatalogItem({
          id: req.params.id,
          adminId: req.user._id,
          isSubcategory,
        });

        res.status(200).json({
          success: true,

          message:
            `${resource} deleted successfully`,
        });
      }
    ),
  };
};

export const categoryController =
  createControllers(false);

export const subcategoryController =
  createControllers(true);