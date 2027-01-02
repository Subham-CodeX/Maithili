import asyncHandler
  from "../utils/asyncHandler.js";

import {
  getModerationStats,
  listModerationProducts,
  getModerationProduct,
  getModerationHistory,
  approveModerationProduct,
  rejectModerationProduct,
} from "../services/adminProductService.js";

const respond = (
  res,
  message,
  data
) =>
  res.status(200).json({
    success: true,
    message,
    data,
  });

export const getStats =
  asyncHandler(
    async (req, res) => {
      const data =
        await getModerationStats();

      return respond(
        res,
        "Moderation statistics retrieved",
        data
      );
    }
  );

export const listProducts =
  asyncHandler(
    async (req, res) => {
      const data =
        await listModerationProducts(
          req.query
        );

      return respond(
        res,
        "Submitted products retrieved",
        data
      );
    }
  );

export const getProduct =
  asyncHandler(
    async (req, res) => {
      const data =
        await getModerationProduct(
          req.params.id
        );

      return respond(
        res,
        "Product review details retrieved",
        data
      );
    }
  );

export const getHistory =
  asyncHandler(
    async (req, res) => {
      const data =
        await getModerationHistory(
          req.params.id,
          req.query
        );

      return respond(
        res,
        "Moderation history retrieved",
        data
      );
    }
  );

export const approveProduct =
  asyncHandler(
    async (req, res) => {
      const data =
        await approveModerationProduct(
          req.user._id,
          req.params.id,
          req.body
        );

      return respond(
        res,
        "Product approved successfully",
        data
      );
    }
  );

export const rejectProduct =
  asyncHandler(
    async (req, res) => {
      const data =
        await rejectModerationProduct(
          req.user._id,
          req.params.id,
          req.body
        );

      return respond(
        res,
        "Product rejected successfully",
        data
      );
    }
  );
