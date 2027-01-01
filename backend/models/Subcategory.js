import mongoose from "mongoose";

import Category from "./Category.js";

import {
  CATALOG_LIMITS,
} from "../config/catalogConfig.js";

import {
  createSlug,
} from "../utils/slugUtils.js";

const subcategorySchema =
  new mongoose.Schema(
    {
      category: {
        type: mongoose.Schema.Types.ObjectId,

        ref: "Category",

        required: true,
      },

      name: {
        type: String,

        required: true,

        trim: true,

        minlength: 2,

        maxlength:
          CATALOG_LIMITS.SUBCATEGORY_NAME_MAX,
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

subcategorySchema.pre(
  "validate",

  async function () {
    if (!this.slug && this.name) {
      this.slug = createSlug(this.name);
    } else if (this.slug) {
      this.slug = createSlug(this.slug);
    }

    if (
      this.category &&
      mongoose.isValidObjectId(this.category)
    ) {
      const exists = await Category.exists({
        _id: this.category,
      });

      if (!exists) {
        this.invalidate(
          "category",

          "Parent category does not exist"
        );
      }
    }
  }
);

subcategorySchema.index(
  {
    category: 1,

    slug: 1,
  },

  {
    unique: true,
  }
);

subcategorySchema.index({
  category: 1,

  isActive: 1,

  displayOrder: 1,
});

const Subcategory = mongoose.model(
  "Subcategory",

  subcategorySchema
);

export default Subcategory;