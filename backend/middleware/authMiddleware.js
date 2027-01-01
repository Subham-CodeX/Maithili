import mongoose from "mongoose";

import User from "../models/User.js";
import Session from "../models/Session.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  verifyAccessToken,
} from "../utils/tokenUtils.js";

import {
  COOKIE_NAMES,
} from "../utils/cookieUtils.js";

import {
  assertAccountEligible,
} from "../services/sessionService.js";

import {
  ROLES,
} from "../config/authConfig.js";


export const protect = asyncHandler(
  async (req, res, next) => {
    const token =
      req.cookies?.[
        COOKIE_NAMES.ACCESS
      ];

    if (!token) {
      throw new ApiError(
        401,

        "Authentication required",

        "AUTH_REQUIRED"
      );
    }

    let decoded;

    try {
      decoded =
        verifyAccessToken(token);
    } catch (error) {
      if (
        error.name ===
        "TokenExpiredError"
      ) {
        throw new ApiError(
          401,

          "Access token expired",

          "ACCESS_TOKEN_EXPIRED"
        );
      }

      throw new ApiError(
        401,

        "Invalid access token",

        "INVALID_ACCESS_TOKEN"
      );
    }

    if (
      decoded.type !== "access" ||

      !mongoose.isValidObjectId(
        decoded.sub
      ) ||

      !mongoose.isValidObjectId(
        decoded.sid
      )
    ) {
      throw new ApiError(
        401,

        "Invalid authentication payload",

        "INVALID_TOKEN_PAYLOAD"
      );
    }

    const session =
      await Session.findOne({
        _id: decoded.sid,

        user: decoded.sub,

        revokedAt: null,

        expiresAt: {
          $gt: new Date(),
        },
      });

    if (!session) {
      throw new ApiError(
        401,

        "Session expired or revoked",

        "SESSION_INVALID"
      );
    }


    const user =
      await User.findById(
        decoded.sub
      );

    assertAccountEligible(user);

    if (
      user.passwordChangedAt &&
      session.createdAt <
        user.passwordChangedAt
    ) {
      throw new ApiError(
        401,

        "Password changed. Please log in again.",

        "SESSION_INVALID"
      );
    }

    req.user = user;

    req.sessionId =
      session._id;

    next();
  }
);

export const authorize = (
  ...allowedRoles
) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new ApiError(
          401,

          "Authentication required",

          "AUTH_REQUIRED"
        )
      );
    }

    if (
      !allowedRoles.includes(
        req.user.role
      )
    ) {
      return next(
        new ApiError(
          403,

          "You do not have permission to access this resource",

          "FORBIDDEN"
        )
      );
    }

    next();
  };
};


export const adminOnly =
  authorize(
    ROLES.ADMIN
  );

export const sellerOnly =
  authorize(
    ROLES.SELLER
  );

export const buyerOnly =
  authorize(
    ROLES.BUYER
  );