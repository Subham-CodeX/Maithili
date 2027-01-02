import { randomUUID } from "node:crypto";

import MediaCleanupJob from "../models/MediaCleanupJob.js";
import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";

import {
  deleteCloudImage,
} from "./cloudinaryService.js";

import {
  getMediaRootFolder,
} from "../config/mediaConfig.js";

const INTERVAL_MS = 30_000;
const LOCK_DURATION_MS = 300_000;
const MAX_BATCH_SIZE = 10;

let timer = null;
let running = false;

export const isManagedMedia = (
  publicId
) => {
  return (
    typeof publicId === "string" &&
    publicId.startsWith(
      `${getMediaRootFolder()}/sellers/`
    ) &&
    /^[a-zA-Z0-9_/-]+$/.test(publicId) &&
    !publicId.includes("//") &&
    !publicId.endsWith("/")
  );
};

export const enqueueMediaCleanup =
  async (publicId, session = null) => {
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

const claimCleanupJob = async () => {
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
          Date.now() + LOCK_DURATION_MS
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

const processCleanupJob = async (
  job
) => {
  const filter = {
    _id: job._id,
    lockToken: job.lockToken,
    status: "processing",
  };

  try {
    const [productReference, variantReference] =
      await Promise.all([
        Product.exists({
          "media.publicId": job.publicId,
        }),

        ProductVariant.exists({
          "image.publicId": job.publicId,
        }),
      ]);

    // Never delete an asset that is
    // still referenced by the catalog.
    if (
      productReference ||
      variantReference
    ) {
      throw new Error(
        "Cloud asset is still referenced"
      );
    }

    await deleteCloudImage(
      job.publicId
    );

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
      }
    );

    console.log(
      "Media cleanup completed:",
      job.publicId
    );
  } catch (error) {
    const retryDelay = Math.min(
      30_000 *
        2 ** Math.min(job.attempts, 10),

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
            Date.now() + retryDelay
          ),
        },
      }
    );
  }
};

export const runMediaCleanup =
  async () => {
    if (running) return;

    running = true;

    try {
      for (
        let index = 0;
        index < MAX_BATCH_SIZE;
        index++
      ) {
        const job =
          await claimCleanupJob();

        if (!job) break;

        await processCleanupJob(job);
      }
    } catch (error) {
      console.error(
        "Media cleanup worker failed:",
        error.message
      );
    } finally {
      running = false;
    }
  };

export const startMediaCleanupWorker =
  () => {
    if (timer) return;

    timer = setInterval(
      () => {
        void runMediaCleanup();
      },

      INTERVAL_MS
    );

    timer.unref();

    void runMediaCleanup();

    console.log(
      "Media cleanup worker started"
    );
  };

export const stopMediaCleanupWorker =
  async () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }

    while (running) {
      await new Promise(
        (resolve) =>
          setTimeout(resolve, 100)
      );
    }
  };
