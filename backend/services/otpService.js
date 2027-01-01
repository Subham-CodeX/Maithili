import EmailOTP from "../models/EmailOTP.js";

import ApiError from "../utils/ApiError.js";

import {
  authConfig,
  OTP_PURPOSES,
} from "../config/authConfig.js";

import {
  generateOTP,
  hashOTP,
  compareHashes,
} from "../utils/tokenUtils.js";

import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "./emailService.js";


export const issueOTP = async ({
  user,
  purpose,
}) => {
  if (
    !Object.values(
      OTP_PURPOSES
    ).includes(purpose)
  ) {
    throw new ApiError(
      400,

      "Invalid OTP purpose",

      "INVALID_OTP_PURPOSE"
    );
  }

  const now = new Date();

  const cooldownDate = new Date(
    now.getTime() -
      authConfig.otpResendSeconds * 1000
  );

  const otp = generateOTP();

  const otpHash = hashOTP({
    otp,

    userId: user._id,

    email: user.email,

    purpose,
  });

  const expiresAt = new Date(
    now.getTime() +
      authConfig.otpExpiresMinutes *
        60 *
        1000
  );

  let record;

  try {
    record =
      await EmailOTP.findOneAndUpdate(
        {
          user: user._id,

          purpose,

          lastSentAt: {
            $lte: cooldownDate,
          },
        },

        {
          $set: {
            email: user.email,

            otpHash,

            attempts: 0,

            expiresAt,

            lastSentAt: now,

            consumedAt: null,
          },
        },

        {
          upsert: true,

          returnDocument: "after",

          runValidators: true,
        }
      );
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(
        429,

        `Please wait ${authConfig.otpResendSeconds} seconds before requesting another code`,

        "OTP_COOLDOWN"
      );
    }

    throw error;
  }

  try {
    const emailData = {
      email: user.email,

      name: user.name,

      otp,
    };

    if (
      purpose ===
      OTP_PURPOSES.EMAIL_VERIFICATION
    ) {
      await sendVerificationEmail(
        emailData
      );
    }

    if (
      purpose ===
      OTP_PURPOSES.PASSWORD_RESET
    ) {
      await sendPasswordResetEmail(
        emailData
      );
    }
  } catch (error) {

    await EmailOTP.deleteOne({
      _id: record._id,

      otpHash,

      lastSentAt: now,
    });

    throw error;
  }

  return {
    expiresIn:
      authConfig.otpExpiresMinutes *
      60,

    resendAfter:
      authConfig.otpResendSeconds,
  };
};


export const verifyOTP = async ({
  user,
  purpose,
  otp,
}) => {
  if (
    !/^\d{6}$/.test(String(otp))
  ) {
    throw new ApiError(
      400,

      "Enter a valid six-digit code",

      "INVALID_OTP_FORMAT"
    );
  }

  const now = new Date();

  const record =
    await EmailOTP.findOneAndUpdate(
      {
        user: user._id,

        email: user.email,

        purpose,

        consumedAt: null,

        expiresAt: {
          $gt: now,
        },

        attempts: {
          $lt: authConfig.otpMaxAttempts,
        },
      },

      {
        $inc: {
          attempts: 1,
        },
      },

      {
        returnDocument: "after",
      }
    ).select("+otpHash");

  if (!record) {
    throw new ApiError(
      400,

      "Code expired, already used or attempt limit reached. Request a new code.",

      "OTP_UNAVAILABLE"
    );
  }

  const candidateHash = hashOTP({
    otp,

    userId: user._id,

    email: user.email,

    purpose,
  });

  const isValid = compareHashes(
    record.otpHash,

    candidateHash
  );

  if (!isValid) {
    throw new ApiError(
      400,

      "Incorrect verification code",

      "INVALID_OTP",

      {
        remainingAttempts:
          Math.max(
            0,

            authConfig.otpMaxAttempts -
              record.attempts
          ),
      }
    );
  }


  const consumed =
    await EmailOTP.findOneAndUpdate(
      {
        _id: record._id,

        otpHash: record.otpHash,

        lastSentAt: record.lastSentAt,

        consumedAt: null,

        expiresAt: {
          $gt: new Date(),
        },
      },

      {
        $set: {
          consumedAt: new Date(),
        },
      },

      {
        returnDocument: "after",
      }
    );

  if (!consumed) {
    throw new ApiError(
      400,

      "Verification code is no longer valid",

      "OTP_ALREADY_USED"
    );
  }

  return true;
};


export const invalidateUserOTPs =
  async (userId) => {
    return EmailOTP.deleteMany({
      user: userId,
    });
  };