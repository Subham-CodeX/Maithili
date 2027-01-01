import mongoose from "mongoose";

import {
  CATALOG_LIMITS,
} from "../config/catalogConfig.js";

import {
  createSlug,
} from "../utils/slugUtils.js";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,

      required: true,

      trim: true,

      minlength: 2,

      maxlength:
        CATALOG_LIMITS.CATEGORY_NAME_MAX,
    },

    nameBn: {
      type: String,

      trim: true,

      default: "",

      maxlength: 100,
    },

    slug: {
      type: String,

      required: true,

      unique: true,

      trim: true,

      maxlength: 160,
    },

    description: {
      type: String,

      trim: true,

      default: "",

      maxlength: 1000,
    },

    image: {
      url: {
        type: String,

        default: "",
      },

      publicId: {
        type: String,

        default: "",
      },
    },

    isActive: {
      type: Boolean,

      default: true,

      index: true,
    },

    isFeatured: {
      type: Boolean,

      default: false,
    },

    displayOrder: {
      type: Number,

      default: 0,

      min: 0,

      validate: Number.isSafeInteger,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      default: null,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      default: null,
    },
  },

  {
    timestamps: true,

    optimisticConcurrency: true,
  }
);

categorySchema.pre(
  "validate",

  function () {
    if (!this.slug && this.name) {
      this.slug = createSlug(this.name);
    } else if (this.slug) {
      this.slug = createSlug(this.slug);
    }
  }
);

categorySchema.index({
  isActive: 1,

  displayOrder: 1,
});

categorySchema.index({
  isActive: 1,

  isFeatured: 1,
});

const Category = mongoose.model(
  "Category",

  categorySchema
);

export default Category;