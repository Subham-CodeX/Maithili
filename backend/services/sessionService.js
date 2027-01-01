import Session from "../models/Session.js";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

import {
  authConfig,
  ACCOUNT_STATUS,
} from "../config/authConfig.js";

import {
  generateAccessToken,

  generateRefreshToken,

  hashRefreshToken,
} from "../utils/tokenUtils.js";


export const assertAccountEligible = (
  user
) => {
  if (!user) {
    throw new ApiError(
      401,

      "Account not found",

      "ACCOUNT_NOT_FOUND"
    );
  }

  if (
    user.accountStatus !==
    ACCOUNT_STATUS.ACTIVE
  ) {
    throw new ApiError(
      403,

      "Your account is not active",

      "ACCOUNT_INACTIVE"
    );
  }

  if (!user.isEmailVerified) {
    throw new ApiError(
      403,

      "Please verify your email address",

      "EMAIL_NOT_VERIFIED"
    );
  }
};

export const createSession = async ({
  user,
  req,
}) => {
  assertAccountEligible(user);

  const refreshToken =
    generateRefreshToken();

  const refreshTokenHash =
    hashRefreshToken(
      refreshToken
    );

  const expiresAt = new Date(
    Date.now() +
      authConfig.refreshTokenCookieMs
  );

  const session =
    await Session.create({
      user: user._id,

      refreshTokenHash,

      userAgent: (
        req.get("user-agent") || ""
      ).slice(0, 500),

      ipAddress: (
        req.ip || ""
      ).slice(0, 100),

      expiresAt,

      lastUsedAt: new Date(),
    });

  const accessToken =
    generateAccessToken({
      userId: user._id,

      sessionId: session._id,
    });

  return {
    sessionId: session._id,

    accessToken,

    refreshToken,

    expiresAt,
  };
};

export const refreshSession = async (
  currentRefreshToken
) => {
  if (
    typeof currentRefreshToken !==
      "string" ||
    !/^[a-f0-9]{128}$/.test(
      currentRefreshToken
    )
  ) {
    throw new ApiError(
      401,

      "Invalid refresh token",

      "INVALID_REFRESH_TOKEN"
    );
  }

  const currentHash =
    hashRefreshToken(
      currentRefreshToken
    );

  const session =
    await Session.findOne({
      refreshTokenHash:
        currentHash,

      revokedAt: null,

      expiresAt: {
        $gt: new Date(),
      },
    });

  if (!session) {
    throw new ApiError(
      401,

      "Session expired or invalid",

      "SESSION_EXPIRED"
    );
  }

  const user = await User.findById(
    session.user
  );

  assertAccountEligible(user);

  if (
    user.passwordChangedAt &&
    session.createdAt < user.passwordChangedAt
  ) {
    await revokeSession({
      sessionId: session._id,

      userId: user._id,

      reason: "password_changed",
    });

    throw new ApiError(
      401,

      "Password changed. Please log in again.",

      "SESSION_INVALID"
    );
  }

  const newRefreshToken =
    generateRefreshToken();

  const newRefreshTokenHash =
    hashRefreshToken(
      newRefreshToken
    );


  const updatedSession =
    await Session.findOneAndUpdate(
      {
        _id: session._id,

        refreshTokenHash:
          currentHash,

        revokedAt: null,

        expiresAt: {
          $gt: new Date(),
        },
      },

      {
        $set: {
          refreshTokenHash:
            newRefreshTokenHash,

          lastUsedAt:
            new Date(),
        },
      },

      {
        returnDocument: "after",
      }
    );

  if (!updatedSession) {
    throw new ApiError(
      401,

      "Refresh token is no longer valid",

      "REFRESH_TOKEN_INVALIDATED"
    );
  }

  const accessToken =
    generateAccessToken({
      userId: user._id,

      sessionId:
        updatedSession._id,
    });

  return {
    user,

    accessToken,

    refreshToken:
      newRefreshToken,

    expiresAt:
      updatedSession.expiresAt,
  };
};

export const revokeSession = async ({
  sessionId,
  userId,
  reason = "logout",
}) => {
  return Session.updateOne(
    {
      _id: sessionId,

      user: userId,

      revokedAt: null,
    },

    {
      $set: {
        revokedAt:
          new Date(),

        revokeReason:
          reason,
      },
    }
  );
};

export const revokeSessionByToken =
  async (refreshToken) => {
    if (
      typeof refreshToken !== "string" ||
      !/^[a-f0-9]{128}$/.test(
        refreshToken
      )
    ) {
      return;
    }

    return Session.updateOne(
      {
        refreshTokenHash:
          hashRefreshToken(
            refreshToken
          ),

        revokedAt: null,
      },

      {
        $set: {
          revokedAt:
            new Date(),

          revokeReason:
            "logout",
        },
      }
    );
  };

export const revokeAllUserSessions =
  async (
    userId,
    reason = "security_update"
  ) => {
    return Session.updateMany(
      {
        user: userId,

        revokedAt: null,
      },

      {
        $set: {
          revokedAt:
            new Date(),

          revokeReason:
            reason,
        },
      }
    );
  };


export const getActiveUserSessions =
  async ({
    userId,
    currentSessionId,
  }) => {
    const sessions = await Session.find({
      user: userId,

      revokedAt: null,

      expiresAt: {
        $gt: new Date(),
      },
    })
      .select(
        "_id userAgent ipAddress createdAt lastUsedAt expiresAt"
      )
      .sort({
        lastUsedAt: -1,
      })
      .lean();

    return sessions.map((session) => ({
      id: String(session._id),

      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      createdAt: session.createdAt,
      lastUsedAt: session.lastUsedAt,
      expiresAt: session.expiresAt,

      isCurrent:
        String(session._id) ===
        String(currentSessionId),
    }));
  };