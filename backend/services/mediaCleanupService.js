import { randomUUID } from "node:crypto";

import mongoose from "mongoose";

import MediaCleanupJob
  from "../models/MediaCleanupJob.js";

import MediaUploadIntent
  from "../models/MediaUploadIntent.js";

import Product
  from "../models/Product.js";

import ProductVariant
  from "../models/ProductVariant.js";

import Category
  from "../models/Category.js";

import Subcategory
  from "../models/Subcategory.js";

import {
  deleteCloudImage,
} from "./cloudinaryService.js";

import {
  MEDIA_RECOVERY_CONFIG,
} from "../config/mediaConfig.js";

import {
  isRecoverablePublicId,
  recoverExpiredUploads,
} from "./mediaUploadIntentService.js";

const INTERVAL_MS = 30_000;

const LOCK_DURATION_MS = 300_000;

const MAX_BATCH_SIZE = 10;

let timer = null;
let running = false;

export const isManagedMedia =
  isRecoverablePublicId;

export const enqueueMediaCleanup =
  async (
    publicId,
    session = null
  ) => {
    if (!isManagedMedia(publicId)) {
      return;
    }

    await MediaCleanupJob.updateOne(
      {
        publicId,
      },

      {
        $setOnInsert: {
          publicId,

          status: "pending",

          attempts: 0,

          nextAttemptAt: new Date(),
        },
      },

      {
        upsert: true,
        session,
      }
    );
  };

export const claimCleanupJob =
  async () => {
    const now = new Date();

    return MediaCleanupJob.findOneAndUpdate(
      {
        $or: [
          {
            status: "pending",

            nextAttemptAt: {
              $lte: now,
            },
          },

          {
            status: "processing",

            lockedUntil: {
              $lte: now,
            },
          },
        ],
      },

      {
        $set: {
          status: "processing",

          lockToken: randomUUID(),

          lockedUntil: new Date(
            Date.now() +
            LOCK_DURATION_MS
          ),
        },

        $inc: {
          attempts: 1,
        },
      },

      {
        sort: {
          nextAttemptAt: 1,
        },

        returnDocument: "after",
      }
    );
  };

export const hasMediaReference =
  async (publicId) => {
    const references =
      await Promise.all([
        Product.exists({
          "media.publicId": publicId,
        }),

        ProductVariant.exists({
          "image.publicId": publicId,
        }),

        Category.exists({
          "image.publicId": publicId,
        }),

        Subcategory.exists({
          "image.publicId": publicId,
        }),
      ]);

    return references.some(Boolean);
  };

const retryJob = async (
  job,
  filter,
  error
) => {
  const retryDelay =
    Math.min(
      30_000 *
        2 ** Math.min(
          job.attempts,
          10
        ),

      24 * 60 * 60 * 1000
    );

  await MediaCleanupJob.updateOne(
    filter,

    {
      $set: {
        status: "pending",

        lockedUntil: null,

        lockToken: null,

        lastError: String(
          error.message ||
          "Media cleanup failed"
        ).slice(0, 500),

        nextAttemptAt: new Date(
          Date.now() +
          retryDelay
        ),
      },
    }
  );
};

export const processCleanupJob =
  async (
    job,
    removeImage = deleteCloudImage
  ) => {
    const filter = {
      _id: job._id,

      lockToken: job.lockToken,

      status: "processing",
    };

    try {
      if (
        !isManagedMedia(job.publicId)
      ) {
        throw new Error(
          "Unsafe cloud asset identifier"
        );
      }

      const owned =
        await MediaCleanupJob.exists({
          ...filter,

          lockedUntil: {
            $gt: new Date(),
          },
        });

      if (!owned) {
        return;
      }

      const intent =
        await MediaUploadIntent.findOne({
          publicId: job.publicId,
        });

      if (
        intent &&
        [
          "reserved",
          "uploading",
          "uploaded",
        ].includes(intent.status)
      ) {
        throw new Error(
          "Cloud asset has an active upload intent"
        );
      }

      if (
        await hasMediaReference(
          job.publicId
        )
      ) {
        throw new Error(
          "Cloud asset is still referenced"
        );
      }

      await removeImage(
        job.publicId
      );

      await mongoose.connection.transaction(
        async (session) => {
          const result =
            await MediaCleanupJob.updateOne(
              filter,

              {
                $set: {
                  status: "completed",

                  completedAt: new Date(),

                  lockedUntil: null,

                  lockToken: null,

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
            return;
          }

          await MediaUploadIntent.updateOne(
            {
              publicId: job.publicId,

              status: "recovery",
            },

            {
              $set: {
                status: "cleaned",

                cleanedAt: new Date(),

                // Keep the recovery record
                // until a delayed recheck.

                leaseUntil: new Date(
                  Date.now() +
                  MEDIA_RECOVERY_CONFIG
                    .LATE_UPLOAD_RECHECK_MS
                ),

                purgeAt: null,

                lastError: "",
              },
            },

            {
              session,
            }
          );
        }
      );

      console.log(
        "Media cleanup completed:",
        job.publicId
      );
    } catch (error) {
      await retryJob(
        job,
        filter,
        error
      );
    }
  };

export const recheckLateUploads =
  async (
    removeImage = deleteCloudImage
  ) => {
    const intents =
      await MediaUploadIntent.find({
        status: "cleaned",

        purgeAt: null,

        leaseUntil: {
          $lte: new Date(),
        },
      })
        .sort({
          leaseUntil: 1,
        })
        .limit(MAX_BATCH_SIZE);

    for (const intent of intents) {

      const claimed =
        await MediaUploadIntent.findOneAndUpdate(
          {
            _id: intent._id,

            status: "cleaned",

            purgeAt: null,

            leaseUntil: {
              $lte: new Date(),
            },
          },

          {
            $set: {
              leaseUntil: new Date(
                Date.now() +
                LOCK_DURATION_MS
              ),
            },
          },

          {
            returnDocument: "after",
          }
        );

      if (!claimed) {
        continue;
      }

      const filter = {
        _id: claimed._id,

        status: "cleaned",

        leaseUntil: claimed.leaseUntil,

        purgeAt: null,
      };

      try {
        if (
          !isManagedMedia(
            claimed.publicId
          ) ||

          await hasMediaReference(
            claimed.publicId
          )
        ) {
          throw new Error(
            "Late upload cleanup is unsafe"
          );
        }

        await removeImage(
          claimed.publicId
        );

        await MediaUploadIntent.updateOne(
          filter,

          {
            $set: {
              purgeAt: new Date(
                Date.now() +
                MEDIA_RECOVERY_CONFIG
                  .RETENTION_MS
              ),

              lastError: "",
            },
          }
        );
      } catch (error) {
        await MediaUploadIntent.updateOne(
          filter,

          {
            $set: {
              leaseUntil: new Date(
                Date.now() +
                LOCK_DURATION_MS
              ),

              lastError: String(
                error.message
              ).slice(0, 500),
            },
          }
        );
      }
    }
  };

export const runMediaCleanup =
  async () => {
    if (running) {
      return;
    }

    running = true;

    try {
      await recoverExpiredUploads();

      for (
        let index = 0;
        index < MAX_BATCH_SIZE;
        index++
      ) {
        const job =
          await claimCleanupJob();

        if (!job) {
          break;
        }

        await processCleanupJob(job);
      }

      await recheckLateUploads();
    } catch (error) {
      console.error(
        "Media recovery worker failed:",
        error.message
      );
    } finally {
      running = false;
    }
  };

export const startMediaCleanupWorker =
  () => {
    if (timer) {
      return;
    }

    timer = setInterval(
      () => {
        void runMediaCleanup();
      },

      INTERVAL_MS
    );

    timer.unref();

    void runMediaCleanup();

    console.log(
      "Media cleanup and recovery worker started"
    );
  };

export const stopMediaCleanupWorker =
  async () => {
    if (timer) {
      clearInterval(timer);

      timer = null;
    }

    const deadline =
      Date.now() + 10_000;

    while (
      running &&
      Date.now() < deadline
    ) {
      await new Promise(
        (resolve) =>
          setTimeout(
            resolve,
            100
          )
      );
    }
  };
