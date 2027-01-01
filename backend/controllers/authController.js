import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  ROLES,
  ACCOUNT_STATUS,
  OTP_PURPOSES,
  authConfig,
} from "../config/authConfig.js";

import {
  issueOTP,
  verifyOTP,
  invalidateUserOTPs,
} from "../services/otpService.js";

import {
  createSession,
  refreshSession,
  revokeSession,
  revokeSessionByToken,
  revokeAllUserSessions,
  getActiveUserSessions,
  assertAccountEligible,
} from "../services/sessionService.js";

import {
  sendPasswordChangedEmail,
} from "../services/emailService.js";

import {
  COOKIE_NAMES,

  setAuthCookies,

  clearAuthCookies,
} from "../utils/cookieUtils.js";

import {
  verifyAccessToken,
} from "../utils/tokenUtils.js";


const dummyPasswordHash = bcrypt.hashSync(
  crypto.randomBytes(32).toString("hex"),
  12
);

const otpResponse = {
  expiresIn:
    authConfig.otpExpiresMinutes * 60,

  resendAfter:
    authConfig.otpResendSeconds,
};

const sendPasswordNotification = async (
  user
) => {
  try {
    await sendPasswordChangedEmail({
      email: user.email,

      name: user.name,
    });
  } catch {

    console.warn(
      "Password change notification failed"
    );
  }
};


export const register = asyncHandler(
  async (req, res) => {
    const {
      name,

      email,

      password,

      role = ROLES.BUYER,

      acceptTerms,
    } = req.body;


    if (
      ![
        ROLES.BUYER,
        ROLES.SELLER,
      ].includes(role)
    ) {
      throw new ApiError(
        403,

        "This role cannot be registered publicly",

        "ROLE_NOT_ALLOWED"
      );
    }

    if (acceptTerms !== true) {
      throw new ApiError(
        400,

        "Terms and conditions must be accepted",

        "TERMS_NOT_ACCEPTED"
      );
    }

    const existingUser =
      await User.findOne({ email });

    if (existingUser) {

      throw new ApiError(
        409,

        "An account with this email already exists. Please log in or request email verification.",

        "EMAIL_ALREADY_REGISTERED"
      );
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      isEmailVerified: false,
      accountStatus:
        ACCOUNT_STATUS.ACTIVE,

      termsAcceptedAt:
        new Date(),
    });

    try {
      await issueOTP({
        user,

        purpose:
          OTP_PURPOSES.EMAIL_VERIFICATION,
      });
    } catch (error) {

      if (
        [
          "EMAIL_DELIVERY_FAILED",
          "EMAIL_SERVICE_UNAVAILABLE",
        ].includes(error.code)
      ) {
        return res.status(201).json({
          success: true,

          message:
            "Account created, but the verification email could not be sent. Please request another code.",

          data: {
            email: user.email,
            role: user.role,
            requiresVerification: true,
            otpSent: false,
          },
        });
      }

      throw error;
    }

    res.status(201).json({
      success: true,

      message:
        "Registration successful. Please verify your email.",

      data: {
        email: user.email,
        role: user.role,
        requiresVerification: true,
        otpSent: true,

        ...otpResponse,
      },
    });
  }
);


export const verifyEmail = asyncHandler(
  async (req, res) => {
    const {
      email,
      otp,
    } = req.body;

    const user =
      await User.findOne({ email });

    if (
      !user ||
      user.accountStatus !==
        ACCOUNT_STATUS.ACTIVE
    ) {
      throw new ApiError(
        400,

        "Unable to verify this account",

        "VERIFICATION_FAILED"
      );
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,

        message:
          "Email is already verified. Please log in.",
      });
    }

    await verifyOTP({
      user,

      purpose:
        OTP_PURPOSES.EMAIL_VERIFICATION,

      otp,
    });

    user.isEmailVerified = true;

    user.emailVerifiedAt =
      new Date();

    await user.save();

    res.status(200).json({
      success: true,

      message:
        "Email verified successfully. You can now log in.",

      data: {
        email: user.email,

        isEmailVerified: true,
      },
    });
  }
);

export const resendOTP = asyncHandler(
  async (req, res) => {
    const { email } = req.body;

    const user =
      await User.findOne({ email });

    if (
      user &&
      !user.isEmailVerified &&
      user.accountStatus ===
        ACCOUNT_STATUS.ACTIVE
    ) {
      try {
        await issueOTP({
          user,

          purpose:
            OTP_PURPOSES.EMAIL_VERIFICATION,
        });
      } catch (error) {
        if (
          error.code !== "OTP_COOLDOWN"
        ) {
          throw error;
        }
      }
    }


    res.status(200).json({
      success: true,

      message:
        "If an eligible account exists, a verification code has been sent or was recently requested.",

      data: otpResponse,
    });
  }
);

export const login = asyncHandler(
  async (req, res) => {
    const {
      email,
      password,
    } = req.body;

    const user =
      await User.findOne({
        email,
      }).select("+password");

    if (!user) {
      await bcrypt.compare(
        password,

        dummyPasswordHash
      );

      throw new ApiError(
        401,

        "Invalid email or password",

        "INVALID_CREDENTIALS"
      );
    }

    const isPasswordCorrect =
      await user.comparePassword(
        password
      );

    if (!isPasswordCorrect) {
      throw new ApiError(
        401,

        "Invalid email or password",

        "INVALID_CREDENTIALS"
      );
    }


    assertAccountEligible(user);

    const session =
      await createSession({
        user,

        req,
      });


    const currentUser =
      await User.findById(
        user._id
      ).select("+password");

    if (
      !currentUser ||
      currentUser.password !== user.password ||
      currentUser.accountStatus !==
        ACCOUNT_STATUS.ACTIVE ||
      !currentUser.isEmailVerified
    ) {
      await revokeSession({
        sessionId: session.sessionId,

        userId: user._id,

        reason: "account_changed",
      });

      throw new ApiError(
        401,

        "Account changed. Please log in again.",

        "LOGIN_INVALIDATED"
      );
    }

    await User.updateOne(
      {
        _id: user._id,
      },

      {
        $set: {
          lastLoginAt: new Date(),
        },
      }
    );

    currentUser.lastLoginAt =
      new Date();

    setAuthCookies(
      res,

      session
    );

    res.status(200).json({
      success: true,

      message:
        "Login successful",

      data: {
        user:
          currentUser.toSafeObject(),

        sessionId:
          String(session.sessionId),
      },
    });
  }
);

export const refresh = asyncHandler(
  async (req, res) => {
    const refreshToken =
      req.cookies?.[
        COOKIE_NAMES.REFRESH
      ];

    if (!refreshToken) {
      throw new ApiError(
        401,

        "Refresh token is missing",

        "REFRESH_TOKEN_REQUIRED"
      );
    }

    const session =
      await refreshSession(
        refreshToken
      );

    setAuthCookies(
      res,

      session
    );

    res.status(200).json({
      success: true,

      message:
        "Authentication refreshed",

      data: {
        user:
          session.user.toSafeObject(),
      },
    });
  }
);

export const getMe = asyncHandler(
  async (req, res) => {
    res.status(200).json({
      success: true,

      data: {
        user:
          req.user.toSafeObject(),

        sessionId:
          String(req.sessionId),
      },
    });
  }
);

export const logout = asyncHandler(
  async (req, res) => {
    const refreshToken =
      req.cookies?.[
        COOKIE_NAMES.REFRESH
      ];

    const accessToken =
      req.cookies?.[
        COOKIE_NAMES.ACCESS
      ];


    if (refreshToken) {
      await revokeSessionByToken(
        refreshToken
      );
    }


    if (accessToken) {
      let decoded;

      try {
        decoded =
          verifyAccessToken(
            accessToken
          );
      } catch {
        decoded = null;
      }

      if (
        decoded?.type === "access" &&
        /^[a-f0-9]{24}$/i.test(
          decoded.sid || ""
        ) &&
        /^[a-f0-9]{24}$/i.test(
          decoded.sub || ""
        )
      ) {
        await revokeSession({
          sessionId: decoded.sid,

          userId: decoded.sub,

          reason: "logout",
        });
      }
    }

    clearAuthCookies(res);

    res.status(200).json({
      success: true,

      message:
        "Logged out successfully",
    });
  }
);

export const logoutAll = asyncHandler(
  async (req, res) => {
    const result =
      await revokeAllUserSessions(
        req.user._id,

        "logout_all_devices"
      );

    clearAuthCookies(res);

    res.status(200).json({
      success: true,

      message:
        "Logged out from all devices",

      data: {
        revokedSessions:
          result.modifiedCount,
      },
    });
  }
);

export const forgotPassword =
  asyncHandler(
    async (req, res) => {
      const { email } = req.body;

      const user =
        await User.findOne({
          email,
        });

      if (
        user &&
        user.isEmailVerified &&
        user.accountStatus ===
          ACCOUNT_STATUS.ACTIVE
      ) {
        try {
          await issueOTP({
            user,

            purpose:
              OTP_PURPOSES.PASSWORD_RESET,
          });
        } catch (error) {
          if (
            error.code !== "OTP_COOLDOWN"
          ) {

            console.warn(
              "Password reset email request failed"
            );
          }
        }
      }

      res.status(200).json({
        success: true,

        message:
          "If an eligible account exists, a password reset code has been sent or was recently requested.",

        data: otpResponse,
      });
    }
  );


export const resetPassword =
  asyncHandler(
    async (req, res) => {
      const {
        email,

        otp,

        newPassword,
      } = req.body;

      const user =
        await User.findOne({
          email,
        }).select("+password");

      if (
        !user ||
        !user.isEmailVerified ||
        user.accountStatus !==
          ACCOUNT_STATUS.ACTIVE
      ) {
        throw new ApiError(
          400,

          "Invalid or expired password reset request",

          "PASSWORD_RESET_FAILED"
        );
      }

      await verifyOTP({
        user,

        purpose:
          OTP_PURPOSES.PASSWORD_RESET,

        otp,
      });

      user.password =
        newPassword;

      await user.save();

      await revokeAllUserSessions(
        user._id,

        "password_reset"
      );

      await invalidateUserOTPs(
        user._id
      );

      clearAuthCookies(res);

      await sendPasswordNotification(
        user
      );

      res.status(200).json({
        success: true,

        message:
          "Password reset successfully. Please log in with your new password.",
      });
    }
  );


export const changePassword =
  asyncHandler(
    async (req, res) => {
      const {
        currentPassword,

        newPassword,
      } = req.body;

      const user =
        await User.findById(
          req.user._id
        ).select("+password");

      assertAccountEligible(user);

      const isPasswordCorrect =
        await user.comparePassword(
          currentPassword
        );

      if (!isPasswordCorrect) {
        throw new ApiError(
          400,

          "Current password is incorrect",

          "INCORRECT_PASSWORD"
        );
      }

      const isSamePassword =
        await user.comparePassword(
          newPassword
        );

      if (isSamePassword) {
        throw new ApiError(
          400,

          "New password must be different",

          "SAME_PASSWORD"
        );
      }

      user.password =
        newPassword;

      await user.save();

      await revokeAllUserSessions(
        user._id,

        "password_changed"
      );

      await invalidateUserOTPs(
        user._id
      );

      clearAuthCookies(res);

      await sendPasswordNotification(
        user
      );

      res.status(200).json({
        success: true,

        message:
          "Password changed successfully. Please log in again.",
      });
    }
  );

export const updateProfile =
  asyncHandler(
    async (req, res) => {
      const allowedFields = [
        "name",

        "phone",
      ];

      const updates = {};

      for (
        const field of allowedFields
      ) {
        if (
          Object.hasOwn(
            req.body,
            field
          )
        ) {
          updates[field] =
            req.body[field];
        }
      }

      if (
        Object.keys(updates).length === 0
      ) {
        throw new ApiError(
          400,

          "No valid profile fields provided",

          "NO_PROFILE_UPDATES"
        );
      }

      const user =
        await User.findOneAndUpdate(
          {
            _id: req.user._id,

            accountStatus:
              ACCOUNT_STATUS.ACTIVE,
          },

          {
            $set: updates,
          },

          {
            returnDocument: "after",

            runValidators: true,
          }
        );

      assertAccountEligible(user);

      res.status(200).json({
        success: true,

        message:
          "Profile updated successfully",

        data: {
          user:
            user.toSafeObject(),
        },
      });
    }
  );


export const getSessions =
  asyncHandler(
    async (req, res) => {
      const sessions =
        await getActiveUserSessions({
          userId: req.user._id,

          currentSessionId:
            req.sessionId,
        });

      res.status(200).json({
        success: true,

        data: {
          count:
            sessions.length,

          sessions,
        },
      });
    }
  );


export const deleteSession =
  asyncHandler(
    async (req, res) => {
      const sessionId =
        req.params.id;

      const result =
        await revokeSession({
          sessionId,

          userId: req.user._id,

          reason: "device_removed",
        });

      if (
        result.modifiedCount === 0
      ) {
        throw new ApiError(
          404,

          "Active session not found",

          "SESSION_NOT_FOUND"
        );
      }

      const isCurrentSession =
        String(sessionId) ===
        String(req.sessionId);

      if (isCurrentSession) {
        clearAuthCookies(res);
      }

      res.status(200).json({
        success: true,

        message:
          "Session revoked successfully",

        data: {
          isCurrentSession,
        },
      });
    }
  );