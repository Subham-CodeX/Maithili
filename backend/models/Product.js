import mongoose from "mongoose";

import User from "./User.js";
import Category from "./Category.js";
import Subcategory from "./Subcategory.js";

import {
  ROLES,
} from "../config/authConfig.js";

import {
  PRODUCT_STATUS,
  PRODUCT_CONDITION,
  MEDIA_TYPE,
  CATALOG_LIMITS,
} from "../config/catalogConfig.js";

import {
  createUniqueProductSlug,
} from "../utils/slugUtils.js";

const mediaSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: Object.values(MEDIA_TYPE),
      default: MEDIA_TYPE.IMAGE,
    },

    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      match: /^https:\/\/\S+$/i,
    },

    publicId: {
      type: String,
      default: "",
      trim: true,
    },

    alt: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },

    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    isPrimary: {
      type: Boolean,
      default: false,
    },

    width: {
      type: Number,
      default: 0,
      min: 0,
    },

    height: {
      type: Number,
      default: 0,
      min: 0,
    },

    format: {
      type: String,
      default: "",
    },

    bytes: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    _id: true,
  }
);

const attributeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    value: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
  },

  {
    _id: false,
  }
);

const productSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "User",
      required: true,
      immutable: true,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "Category",
      required: true,
    },

    subcategory: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "Subcategory",

      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength:
        CATALOG_LIMITS.PRODUCT_NAME_MAX,
    },

    nameBn: {
      type: String,
      trim: true,
      default: "",
      maxlength: 150,
    },

    slug: {
      type: String,

      required: true,
      unique: true,
      immutable: true,
      maxlength: 220,
    },

    brand: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },

    shortDescription: {
      type: String,
      trim: true,
      default: "",
      maxlength:
        CATALOG_LIMITS.SHORT_DESCRIPTION_MAX,
    },

    description: {
      type: String,

      required: true,
      trim: true,
      minlength: 10,

      maxlength:
        CATALOG_LIMITS.DESCRIPTION_MAX,
    },

    condition: {
      type: String,

      enum: Object.values(
        PRODUCT_CONDITION
      ),

      default: PRODUCT_CONDITION.NEW,
    },

    fabric: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },

    occasion: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },

    careInstructions: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },

    countryOfOrigin: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },

    specifications: {
      type: [attributeSchema],

      default: [],

      validate: {
        validator: (items) =>
          items.length <=
          CATALOG_LIMITS.MAX_ATTRIBUTES,

        message:
          "Too many product specifications",
      },
    },

    media: {
      type: [mediaSchema],

      default: [],

      validate: {
        validator(items) {
          const images = items.filter(
            (item) =>
              item.type === MEDIA_TYPE.IMAGE
          ).length;

          const videos = items.filter(
            (item) =>
              item.type === MEDIA_TYPE.VIDEO
          ).length;

          return (
            images <=
              CATALOG_LIMITS.MAX_IMAGES &&

            videos <=
              CATALOG_LIMITS.MAX_VIDEOS
          );
        },

        message:
          "Maximum 8 images and 2 videos allowed",
      },
    },

    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          maxlength: 50,
        },
      ],

      default: [],

      validate: {
        validator: (items) =>
          items.length <=
          CATALOG_LIMITS.MAX_TAGS,

        message:
          "Maximum 15 tags allowed",
      },
    },

    status: {
      type: String,

      enum: Object.values(PRODUCT_STATUS),

      default: PRODUCT_STATUS.DRAFT,
    },

    isActive: {
      type: Boolean,

      default: true,
    },

    isFeatured: {
      type: Boolean,

      default: false,
    },

    submittedAt: {
      type: Date,

      default: null,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      default: null,
    },

    reviewedAt: {
      type: Date,

      default: null,
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    publishedAt: {
      type: Date,

      default: null,
    },

    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    ratingCount: {
      type: Number,

      default: 0,

      min: 0,

      validate: Number.isSafeInteger,
    },

    soldCount: {
      type: Number,

      default: 0,

      min: 0,

      validate: Number.isSafeInteger,
    },

    returnPolicy: {
      isReturnable: {
        type: Boolean,

        default: false,
      },

      returnDays: {
        type: Number,

        default: 0,
        min: 0,
        max: 30,

        validate: Number.isSafeInteger,
      },
    },
  },

  {
    timestamps: true,

    optimisticConcurrency: true,

    toJSON: {
      virtuals: true,
    },

    toObject: {
      virtuals: true,
    },
  }
);

productSchema.pre(
  "validate",

  async function () {
    if (!this.slug && this.name) {
      this.slug =
        createUniqueProductSlug(this.name);
    }

    if (this.tags?.length) {
      this.tags = [
        ...new Set(
          this.tags
            .map((tag) =>
              tag.trim().toLowerCase()
            )
            .filter(Boolean)
        ),
      ];
    }

    if (
      this.seller &&
      mongoose.isValidObjectId(this.seller)
    ) {
      const seller = await User.exists({
        _id: this.seller,

        role: ROLES.SELLER,
      }).session(this.$session());

      if (!seller) {
        this.invalidate(
          "seller",

          "Invalid seller account"
        );
      }
    }

    if (
      this.category &&
      mongoose.isValidObjectId(this.category)
    ) {
      const category =
        await Category.exists({
          _id: this.category,
        }).session(this.$session());

      if (!category) {
        this.invalidate(
          "category",

          "Category does not exist"
        );
      }
    }

    if (
      this.subcategory &&
      mongoose.isValidObjectId(
        this.subcategory
      ) &&
      mongoose.isValidObjectId(
        this.category
      )
    ) {
      const subcategory =
        await Subcategory.exists({
          _id: this.subcategory,

          category: this.category,
        }).session(this.$session());

      if (!subcategory) {
        this.invalidate(
          "subcategory",

          "Subcategory does not belong to the selected category"
        );
      }
    }

    if (!this.returnPolicy.isReturnable) {
      this.returnPolicy.returnDays = 0;
    }

    if (
      this.returnPolicy.isReturnable &&
      this.returnPolicy.returnDays < 1
    ) {
      this.invalidate(
        "returnPolicy.returnDays",

        "Return period must be at least one day"
      );
    }
  }
);

productSchema.virtual("variants", {
  ref: "ProductVariant",

  localField: "_id",

  foreignField: "product",
});

productSchema.index({
  seller: 1,
  status: 1,
  createdAt: -1,
});

productSchema.index({
  category: 1,
  subcategory: 1,
  status: 1,
  isActive: 1,
});

productSchema.index({
  status: 1,
  isActive: 1,
  publishedAt: -1,
});

productSchema.index({
  status: 1,
  isActive: 1,
  isFeatured: 1,
});

productSchema.index(
  {
    name: "text",
    nameBn: "text",
    brand: "text",
    description: "text",
    tags: "text",
  },

  {
    weights: {
      name: 10,
      nameBn: 10,
      tags: 5,
      brand: 3,
      description: 1,
    },

    name: "product_search_index",

    default_language: "none",
  }
);

productSchema.index({
  status: 1,
  submittedAt: -1,
  _id: -1,
});

productSchema.index({
  status: 1,
  reviewedAt: -1,
  _id: -1,
});

const Product = mongoose.model(
  "Product",

  productSchema
);

export default Product;