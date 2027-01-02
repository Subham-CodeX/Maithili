import mongoose from "mongoose";

const mediaCleanupJobSchema =
  new mongoose.Schema(
    {
      publicId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
      },

      status: {
        type: String,
        enum: [
          "pending",
          "processing",
          "completed",
        ],
        default: "pending",
      },

      attempts: {
        type: Number,
        default: 0,
        min: 0,
      },

      nextAttemptAt: {
        type: Date,
        default: Date.now,
      },

      lockedUntil: {
        type: Date,
        default: null,
      },

      lockToken: {
        type: String,
        default: null,
      },

      lastError: {
        type: String,
        default: "",
        maxlength: 500,
      },

      completedAt: {
        type: Date,
        default: null,
      },
    },

    {
      timestamps: true,
    }
  );

mediaCleanupJobSchema.index({
  status: 1,
  nextAttemptAt: 1,
});

mediaCleanupJobSchema.index({
  status: 1,
  lockedUntil: 1,
});

mediaCleanupJobSchema.index(
  {
    completedAt: 1,
  },
  {
    expireAfterSeconds:
      7 * 24 * 60 * 60,
  }
);

const MediaCleanupJob = mongoose.model(
  "MediaCleanupJob",
  mediaCleanupJobSchema
);

export default MediaCleanupJob;
