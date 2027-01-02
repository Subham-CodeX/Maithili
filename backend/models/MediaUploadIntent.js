import mongoose from "mongoose";

const mediaUploadIntentSchema =
  new mongoose.Schema(
    {
      publicId: {
        type: String,
        required: true,
        unique: true,
        immutable: true,
      },

      seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        immutable: true,
      },

      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
        immutable: true,
      },

      variant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ProductVariant",
        default: null,
        immutable: true,
      },

      purpose: {
        type: String,
        enum: ["products", "variants"],
        required: true,
        immutable: true,
      },

      status: {
        type: String,
        enum: [
          "reserved",
          "uploading",
          "uploaded",
          "committed",
          "recovery",
          "cleaned",
        ],
        default: "reserved",
      },

      leaseUntil: {
        type: Date,
        required: true,
      },

      metadata: {
        url: {
          type: String,
          default: "",
        },

        width: {
          type: Number,
          default: 0,
        },

        height: {
          type: Number,
          default: 0,
        },

        bytes: {
          type: Number,
          default: 0,
        },

        format: {
          type: String,
          default: "",
        },
      },

      lastError: {
        type: String,
        default: "",
        maxlength: 500,
      },

      committedAt: {
        type: Date,
        default: null,
      },

      cleanedAt: {
        type: Date,
        default: null,
      },

      purgeAt: {
        type: Date,
        default: null,
      },
    },

    {
      timestamps: true,
    }
  );

mediaUploadIntentSchema.index({
  status: 1,
  leaseUntil: 1,
});

mediaUploadIntentSchema.index({
  product: 1,
  status: 1,
});

mediaUploadIntentSchema.index(
  {
    purgeAt: 1,
  },
  {
    expireAfterSeconds: 0,
  }
);

const MediaUploadIntent =
  mongoose.model(
    "MediaUploadIntent",
    mediaUploadIntentSchema
  );

export default MediaUploadIntent;
