import mongoose from "mongoose";

import bcrypt from "bcryptjs";

import {
  ROLES,
  ACCOUNT_STATUS,
} from "../config/authConfig.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,

      required: [
        true,
        "Name is required",
      ],

      trim: true,

      minlength: 2,

      maxlength: 80,
    },

    email: {
      type: String,

      required: [
        true,
        "Email is required",
      ],

      unique: true,

      lowercase: true,

      trim: true,

      maxlength: 254,

      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please enter a valid email",
      ],
    },

    password: {
      type: String,

      required: true,

      minlength: 8,

      select: false,

      validate: {
        validator(value) {
          return (
            Buffer.byteLength(value, "utf8") <= 72
          );
        },

        message:
          "Password exceeds the supported length",
      },
    },

    role: {
      type: String,

      enum: Object.values(ROLES),

      default: ROLES.BUYER,

      index: true,
    },

    phone: {
      type: String,

      trim: true,

      default: "",

      maxlength: 20,
    },

    avatar: {
      url: {
        type: String,

        default: "",
      },

      publicId: {
        type: String,

        default: "",
      },
    },

    isEmailVerified: {
      type: Boolean,

      default: false,
    },

    emailVerifiedAt: {
      type: Date,

      default: null,
    },

    accountStatus: {
      type: String,

      enum: Object.values(
        ACCOUNT_STATUS
      ),

      default: ACCOUNT_STATUS.ACTIVE,

      index: true,
    },

    passwordChangedAt: {
      type: Date,

      default: null,
    },

    lastLoginAt: {
      type: Date,

      default: null,
    },

    termsAcceptedAt: {
      type: Date,

      default: null,
    },
  },

  {
    timestamps: true,

    toJSON: {
      transform(doc, ret) {
        delete ret.password;

        delete ret.__v;

        return ret;
      },
    },
  }
);


userSchema.pre(
  "save",
  async function () {
    if (!this.isModified("password")) {
      return;
    }

    this.password = await bcrypt.hash(
      this.password,
      12
    );

    if (!this.isNew) {
      this.passwordChangedAt =
        new Date();
    }
  }
);


userSchema.methods.comparePassword =
  async function (candidatePassword) {
    if (!this.password) {
      return false;
    }

    return bcrypt.compare(
      candidatePassword,
      this.password
    );
  };


userSchema.methods.toSafeObject =
  function () {
    return {
      id: this._id.toString(),

      name: this.name,
      email: this.email,
      phone: this.phone,
      avatar: this.avatar,
      role: this.role,
      isEmailVerified:
        this.isEmailVerified,

      accountStatus:
        this.accountStatus,

      lastLoginAt:
        this.lastLoginAt,

      createdAt:
        this.createdAt,
    };
  };

const User = mongoose.model(
  "User",
  userSchema
);

export default User;