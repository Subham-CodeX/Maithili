import mongoose from "mongoose";

import {
  OTP_PURPOSES,
} from "../config/authConfig.js";

const emailOTPSchema =
  new mongoose.Schema(
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,

        ref: "User",

        required: true,
      },

      email: {
        type: String,

        required: true,

        lowercase: true,

        trim: true,
      },

      purpose: {
        type: String,

        enum: Object.values(
          OTP_PURPOSES
        ),

        required: true,
      },

      otpHash: {
        type: String,

        required: true,

        select: false,
      },

      attempts: {
        type: Number,

        default: 0,

        min: 0,
      },

      expiresAt: {
        type: Date,

        required: true,
      },

      lastSentAt: {
        type: Date,

        required: true,
      },

      consumedAt: {
        type: Date,

        default: null,
      },
    },

    {
      timestamps: true,
    }
  );


emailOTPSchema.index(
  {
    user: 1,

    purpose: 1,
  },
  {
    unique: true,
  }
);

emailOTPSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  }
);

const EmailOTP = mongoose.model(
  "EmailOTP",
  emailOTPSchema
);

export default EmailOTP;