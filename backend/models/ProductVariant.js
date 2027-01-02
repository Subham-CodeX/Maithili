import mongoose from "mongoose";

import Product from "./Product.js";

import {
  CATALOG_LIMITS,
  CURRENCY,
} from "../config/catalogConfig.js";

const variantAttributeSchema =
  new mongoose.Schema(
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
        maxlength: 150,
      },
    },

    {
      _id: false,
    }
  );

const productVariantSchema =
  new mongoose.Schema(
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,

        ref: "Product",
        required: true,
        immutable: true,
      },

      sku: {
        type: String,

        required: true,
        unique: true,
        uppercase: true,
        trim: true,
        minlength: 3,
        maxlength: 80,

        match: /^[A-Z0-9_-]+$/,
      },

      color: {
        name: {
          type: String,

          trim: true,
          default: "",
          maxlength: 80,
        },

        hex: {
          type: String,
          trim: true,
          default: "",

          match: /^(#[0-9A-Fa-f]{6})?$/,
        },
      },

      size: {
        type: String,
        trim: true,
        default: "Free Size",
        maxlength: 50,
      },

      design: {
        type: String,
        trim: true,
        default: "",
        maxlength: 100,
      },

      attributes: {
        type: [variantAttributeSchema],

        default: [],

        validate: {
          validator: (items) =>
            items.length <=
            CATALOG_LIMITS.MAX_ATTRIBUTES,

          message:
            "Too many variant attributes",
        },
      },

      mrp: {
        type: Number,

        required: true,

        min: 1,

        max:
          CATALOG_LIMITS.MAX_PRICE_PAISE,

        validate: Number.isSafeInteger,
      },

      sellingPrice: {
        type: Number,

        required: true,

        min: 1,

        max:
          CATALOG_LIMITS.MAX_PRICE_PAISE,

        validate: Number.isSafeInteger,
      },

      currency: {
        type: String,
        enum: [CURRENCY],
        default: CURRENCY,
        immutable: true,
      },

      stock: {
        type: Number,

        required: true,

        default: 0,

        min: 0,

        max: CATALOG_LIMITS.MAX_STOCK,

        validate: Number.isSafeInteger,
      },

      reservedStock: {
        type: Number,

        default: 0,

        min: 0,

        max: CATALOG_LIMITS.MAX_STOCK,

        validate: Number.isSafeInteger,
      },

      lowStockThreshold: {
        type: Number,

        default:
          CATALOG_LIMITS.DEFAULT_LOW_STOCK,

        min: 0,

        max: CATALOG_LIMITS.MAX_STOCK,

        validate: Number.isSafeInteger,
      },

      image: {
        url: {
          type: String,
          default: "",
          match: /^(https:\/\/\S+)?$/i,
        },

        publicId: {
          type: String,
          default: "",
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

      weightGrams: {
        type: Number,

        default: 0,

        min: 0,

        validate: Number.isSafeInteger,
      },

      dimensions: {
        lengthCm: {
          type: Number,

          default: 0,

          min: 0,
        },

        widthCm: {
          type: Number,

          default: 0,

          min: 0,
        },

        heightCm: {
          type: Number,

          default: 0,

          min: 0,
        },
      },

      isActive: {
        type: Boolean,

        default: true,
      },

      isDefault: {
        type: Boolean,

        default: false,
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

productVariantSchema.pre(
  "validate",

  async function () {
    if (
      this.sellingPrice > this.mrp
    ) {
      this.invalidate(
        "sellingPrice",

        "Selling price cannot exceed MRP"
      );
    }

    if (
      this.reservedStock > this.stock
    ) {
      this.invalidate(
        "reservedStock",

        "Reserved stock cannot exceed total stock"
      );
    }

    if (
      this.product &&
      mongoose.isValidObjectId(this.product)
    ) {
      const product = await Product.exists({
        _id: this.product,
      }).session(this.$session());

      if (!product) {
        this.invalidate(
          "product",

          "Product does not exist"
        );
      }
    }
  }
);

productVariantSchema
  .virtual("availableStock")
  .get(function () {
    return Math.max(
      0,

      this.stock - this.reservedStock
    );
  });

productVariantSchema
  .virtual("discountPercentage")
  .get(function () {
    if (!this.mrp) return 0;

    return Math.round(
      (
        (this.mrp - this.sellingPrice) /
        this.mrp
      ) * 100
    );
  });

productVariantSchema
  .virtual("isLowStock")
  .get(function () {
    return (
      this.availableStock <=
      this.lowStockThreshold
    );
  });

productVariantSchema
  .virtual("isInStock")
  .get(function () {
    return (
      this.isActive &&
      this.availableStock > 0
    );
  });

productVariantSchema.index({
  product: 1,

  isActive: 1,
});

productVariantSchema.index({
  product: 1,

  sellingPrice: 1,
});

productVariantSchema.index(
  {
    product: 1,

    isDefault: 1,
  },

  {
    unique: true,

    partialFilterExpression: {
      isDefault: true,
    },
  }
);

const ProductVariant = mongoose.model(
  "ProductVariant",

  productVariantSchema
);

export default ProductVariant;