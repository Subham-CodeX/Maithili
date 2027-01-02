import MediaUploadIntent
  from "../models/MediaUploadIntent.js";

import MediaCleanupJob
  from "../models/MediaCleanupJob.js";

import ApiError
  from "../utils/ApiError.js";

import {
  MEDIA_RECOVERY_CONFIG,
  MEDIA_PURPOSE,
  getMediaRootFolder,
} from "../config/mediaConfig.js";

const {
  UPLOAD_LEASE_MS,
  RECOVERY_GRACE_MS,
  RETENTION_MS,
  RECOVERY_BATCH_SIZE,
} = MEDIA_RECOVERY_CONFIG;

const activeStatuses = [
  "reserved",
  "uploading",
  "uploaded",
];

const nextLease = () =>
  new Date(
    Date.now() + UPLOAD_LEASE_MS
  );

const conflict = () =>
  new ApiError(
    409,
    "Media upload expired or is no longer available",
    "MEDIA_UPLOAD_INTENT_CONFLICT"
  );

export const isRecoverablePublicId =
  (publicId) => {
    if (
      typeof publicId !== "string"
    ) {
      return false;
    }

    const parts =
      publicId.split("/");

    const objectId =
      /^[a-f0-9]{24}$/;

    const uuid =
      /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;

    if (
      parts[0] !==
        getMediaRootFolder() ||

      parts[1] !== "sellers" ||

      !objectId.test(parts[2] || "") ||

      parts[3] !== "products" ||

      !objectId.test(parts[4] || "")
    ) {
      return false;
    }

    if (
      parts.length === 7 &&
      parts[5] === "gallery"
    ) {
      return uuid.test(parts[6]);
    }

    if (
      parts.length === 8 &&
      parts[5] === "variants"
    ) {
      return (
        objectId.test(parts[6]) &&
        uuid.test(parts[7])
      );
    }

    return false;
  };

export const reserveUploadIntent =
  async (publicId, options) => {
    if (
      !isRecoverablePublicId(publicId)
    ) {
      throw new ApiError(
        400,
        "Invalid upload intent identifier",
        "INVALID_MEDIA_PUBLIC_ID"
      );
    }

    if (
      ![
        MEDIA_PURPOSE.PRODUCT,
        MEDIA_PURPOSE.VARIANT,
      ].includes(options.purpose)
    ) {
      throw new ApiError(
        400,
        "Invalid upload intent purpose",
        "INVALID_MEDIA_PURPOSE"
      );
    }

    const prefix =
      `${getMediaRootFolder()}/sellers/` +
      `${String(options.sellerId).toLowerCase()}/products/` +
      `${String(options.productId).toLowerCase()}/`;

    const expectedPrefix =
      options.purpose === MEDIA_PURPOSE.PRODUCT
        ? `${prefix}gallery/`
        : `${prefix}variants/${String(options.variantId).toLowerCase()}/`;

    if (
      !publicId.startsWith(
        expectedPrefix
      )
    ) {
      throw new ApiError(
        400,
        "Upload intent ownership mismatch",
        "INVALID_MEDIA_PUBLIC_ID"
      );
    }

    return MediaUploadIntent.create({
      publicId,

      seller: options.sellerId,

      product: options.productId,

      variant:
        options.variantId || null,

      purpose: options.purpose,

      status: "reserved",

      leaseUntil: nextLease(),
    });
  };

export const beginUploadIntent =
  async (publicId) => {
    const result =
      await MediaUploadIntent.updateOne(
        {
          publicId,

          status: "reserved",

          leaseUntil: {
            $gt: new Date(),
          },
        },

        {
          $set: {
            status: "uploading",

            leaseUntil: nextLease(),
          },
        }
      );

    if (
      result.modifiedCount !== 1
    ) {
      throw conflict();
    }
  };

export const markUploadCompleted =
  async (publicId, image) => {
    const result =
      await MediaUploadIntent.updateOne(
        {
          publicId,

          status: "uploading",

          leaseUntil: {
            $gt: new Date(),
          },
        },

        {
          $set: {
            status: "uploaded",

            leaseUntil: nextLease(),

            metadata: {
              url: image.url,
              width: image.width,
              height: image.height,
              bytes: image.bytes,
              format: image.format,
            },
          },
        }
      );

    if (
      result.modifiedCount !== 1
    ) {
      throw conflict();
    }
  };

export const commitUploadIntents =
  async (images, session) => {
    if (!session?.inTransaction()) {
      throw new Error(
        "Upload intents must be committed inside a transaction"
      );
    }

    for (const image of images) {
      const result =
        await MediaUploadIntent.updateOne(
          {
            publicId: image.publicId,

            status: "uploaded",

            leaseUntil: {
              $gt: new Date(),
            },
          },

          {
            $set: {
              status: "committed",

              committedAt: new Date(),

              purgeAt: new Date(
                Date.now() +
                RETENTION_MS
              ),

              lastError: "",
            },
          },

          {
            session,
          }
        );

      if (
        result.modifiedCount !== 1
      ) {
        throw conflict();
      }
    }
  };

export const abandonUploadIntent =
  async (
    publicId,
    reason = "Upload not committed"
  ) => {
    return MediaUploadIntent.updateOne(
      {
        publicId,

        status: {
          $in: activeStatuses,
        },
      },

      {
        $set: {
          status: "recovery",

          leaseUntil: new Date(
            Date.now() +
            RECOVERY_GRACE_MS
          ),

          lastError: String(
            reason
          ).slice(0, 500),
        },
      }
    );
  };

export const abandonUploadIntents =
  async (
    images,
    reason
  ) => {
    const results =
      await Promise.allSettled(
        images.map(
          (image) =>
            abandonUploadIntent(
              image.publicId,
              reason
            )
        )
      );

    results.forEach(
      (result, index) => {
        if (
          result.status === "rejected"
        ) {
          console.error(
            "Upload intent recovery deferred:",
            images[index].publicId
          );
        }
      }
    );
  };

export const recoverExpiredUploads =
  async () => {
    const now = new Date();

    // Atomically fence expired uploads.
    // A fenced intent cannot be committed.

    await MediaUploadIntent.updateMany(
      {
        status: {
          $in: activeStatuses,
        },

        leaseUntil: {
          $lte: now,
        },
      },

      {
        $set: {
          status: "recovery",

          leaseUntil: new Date(
            Date.now() +
            RECOVERY_GRACE_MS
          ),

          lastError:
            "Upload lease expired",
        },
      }
    );

    const intents =
      await MediaUploadIntent.find({
        status: "recovery",

        leaseUntil: {
          $lte: now,
        },
      })
        .sort({
          leaseUntil: 1,
        })
        .limit(
          RECOVERY_BATCH_SIZE
        );

    for (const intent of intents) {
      if (
        !isRecoverablePublicId(
          intent.publicId
        )
      ) {
        console.error(
          "Unsafe recovery identifier:",
          intent.publicId
        );

        continue;
      }

      await MediaCleanupJob.updateOne(
        {
          publicId: intent.publicId,
        },

        {
          $setOnInsert: {
            publicId: intent.publicId,

            status: "pending",

            attempts: 0,

            nextAttemptAt: new Date(),
          },
        },

        {
          upsert: true,
        }
      );

      // Defer this intent so other
      // abandoned uploads can be queued.

      await MediaUploadIntent.updateOne(
        {
          _id: intent._id,
          status: "recovery",
        },

        {
          $set: {
            leaseUntil: new Date(
              Date.now() +
              RECOVERY_GRACE_MS
            ),
          },
        }
      );
    }

    return intents.length;
  };
