import mongoose from "mongoose";

const sessionSchema =
  new mongoose.Schema(
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,

        ref: "User",

        required: true,

        index: true,
      },

      refreshTokenHash: {
        type: String,

        required: true,

        unique: true,

        select: false,
      },

      userAgent: {
        type: String,

        default: "",

        maxlength: 500,
      },

      ipAddress: {
        type: String,

        default: "",

        maxlength: 100,
      },

      lastUsedAt: {
        type: Date,

        default: Date.now,
      },

      expiresAt: {
        type: Date,

        required: true,
      },

      revokedAt: {
        type: Date,

        default: null,
      },

      revokeReason: {
        type: String,

        default: "",
      },
    },

    {
      timestamps: true,
    }
  );


sessionSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  }
);

sessionSchema.index({
  user: 1,

  revokedAt: 1,

  expiresAt: 1,
});

const Session = mongoose.model(
  "Session",
  sessionSchema
);

export default Session;