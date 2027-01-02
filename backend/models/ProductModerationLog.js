import mongoose from "mongoose";

const productModerationLogSchema =
  new mongoose.Schema(
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
        immutable: true,
      },

      seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        immutable: true,
      },

      admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        immutable: true,
      },

      action: {
        type: String,
        enum: ["approved", "rejected"],
        required: true,
        immutable: true,
      },

      previousStatus: {
        type: String,
        enum: ["pending"],
        required: true,
        immutable: true,
      },

      newStatus: {
        type: String,
        enum: ["approved", "rejected"],
        required: true,
        immutable: true,
      },

      reason: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
        immutable: true,
      },

      submittedAt: {
        type: Date,
        required: true,
        immutable: true,
      },

      productVersion: {
        type: Number,
        required: true,
        min: 0,
        immutable: true,
      },

      productName: {
        type: String,
        required: true,
        maxlength: 150,
        immutable: true,
      },
    },

    {
      timestamps: {
        createdAt: true,
        updatedAt: false,
      },
    }
  );

productModerationLogSchema.index({
  product: 1,
  createdAt: -1,
  _id: -1,
});

productModerationLogSchema.index({
  admin: 1,
  createdAt: -1,
});

productModerationLogSchema.index(
  {
    product: 1,
    productVersion: 1,
  },
  {
    unique: true,
  }
);

const ProductModerationLog =
  mongoose.model(
    "ProductModerationLog",
    productModerationLogSchema
  );

export default ProductModerationLog;
