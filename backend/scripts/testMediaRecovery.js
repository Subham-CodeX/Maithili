import "dotenv/config";

import assert from "node:assert/strict";

import { randomUUID }
  from "node:crypto";

import mongoose from "mongoose";

import MediaUploadIntent
  from "../models/MediaUploadIntent.js";

import MediaCleanupJob
  from "../models/MediaCleanupJob.js";

import Product
  from "../models/Product.js";

import ProductVariant
  from "../models/ProductVariant.js";

import Category
  from "../models/Category.js";

import Subcategory
  from "../models/Subcategory.js";

import {
  createMediaPublicId,
} from "../services/cloudinaryService.js";

import {
  reserveUploadIntent,
  beginUploadIntent,
  markUploadCompleted,
  commitUploadIntents,
  abandonUploadIntent,
  recoverExpiredUploads,
  isRecoverablePublicId,
} from "../services/mediaUploadIntentService.js";

import {
  claimCleanupJob,
  processCleanupJob,
  enqueueMediaCleanup,
  recheckLateUploads,
} from "../services/mediaCleanupService.js";

import {
  MEDIA_PURPOSE,
} from "../config/mediaConfig.js";

const databaseName =
  `mrt_${randomUUID().replaceAll("-", "")}`;

const objectId = () =>
  new mongoose.Types.ObjectId();

const options = {
  purpose: MEDIA_PURPOSE.PRODUCT,

  sellerId: objectId(),

  productId: objectId(),
};

let passed = 0;
let failed = 0;

const test = async (
  name,
  callback
) => {
  try {
    await MediaUploadIntent.deleteMany({});
    await MediaCleanupJob.deleteMany({});

    await Product.collection.deleteMany({});
    await ProductVariant.collection.deleteMany({});

    await callback();

    passed++;

    console.log(`PASS - ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL - ${name}`);

    console.error(error.message);
  }
};

const createIntent = async () => {
  const publicId =
    createMediaPublicId(options);

  await reserveUploadIntent(
    publicId,
    options
  );

  return publicId;
};

const metadata = (publicId) => ({
  publicId,

  url:
    `https://res.cloudinary.com/test/image/upload/${publicId}.webp`,

  width: 1200,

  height: 1600,

  bytes: 150000,

  format: "webp",
});

const getIntent = (publicId) =>
  MediaUploadIntent.findOne({
    publicId,
  });

const expire = (publicId) =>
  MediaUploadIntent.updateOne(
    {
      publicId,
    },

    {
      $set: {
        leaseUntil: new Date(0),
      },
    }
  );

const createUploaded = async () => {
  const publicId =
    await createIntent();

  await beginUploadIntent(publicId);

  await markUploadCompleted(
    publicId,
    metadata(publicId)
  );

  return publicId;
};

const commit = async (publicId) =>
  mongoose.connection.transaction(
    async (session) => {
      await commitUploadIntents(
        [{ publicId }],
        session
      );
    }
  );

const makeRecoverable =
  async (publicId) => {
    await abandonUploadIntent(
      publicId
    );

    await expire(publicId);

    await recoverExpiredUploads();
  };

const main = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error(
      "MONGO_URI is required"
    );
  }

  await mongoose.connect(
    process.env.MONGO_URI,

    {
      dbName: databaseName,
    }
  );

  if (
    mongoose.connection.name !==
    databaseName
  ) {
    throw new Error(
      "Unsafe test database"
    );
  }

  console.log(
    `Recovery database: ${databaseName}`
  );

  await Promise.all([
    MediaUploadIntent.init(),
    MediaCleanupJob.init(),
    Product.init(),
    ProductVariant.init(),
    Category.init(),
    Subcategory.init(),
  ]);

  await test(
    "Upload intent persisted",

    async () => {
      const publicId =
        await createIntent();

      const intent =
        await getIntent(publicId);

      assert.equal(
        intent.status,
        "reserved"
      );

      assert.ok(
        intent.leaseUntil >
        new Date()
      );
    }
  );

  await test(
    "Duplicate public ID rejected",

    async () => {
      const publicId =
        await createIntent();

      await assert.rejects(
        reserveUploadIntent(
          publicId,
          options
        )
      );
    }
  );

  await test(
    "External public ID rejected",

    async () => {
      assert.equal(
        isRecoverablePublicId(
          "external/image"
        ),
        false
      );

      await assert.rejects(
        reserveUploadIntent(
          "external/image",
          options
        )
      );
    }
  );

  await test(
    "Upload transitions to uploading",

    async () => {
      const publicId =
        await createIntent();

      await beginUploadIntent(
        publicId
      );

      assert.equal(
        (await getIntent(publicId))
          .status,

        "uploading"
      );
    }
  );

  await test(
    "Uploaded metadata persisted",

    async () => {
      const publicId =
        await createUploaded();

      const intent =
        await getIntent(publicId);

      assert.equal(
        intent.status,
        "uploaded"
      );

      assert.equal(
        intent.metadata.format,
        "webp"
      );

      assert.equal(
        intent.metadata.bytes,
        150000
      );
    }
  );

  await test(
    "Upload intent committed transactionally",

    async () => {
      const publicId =
        await createUploaded();

      await commit(publicId);

      const intent =
        await getIntent(publicId);

      assert.equal(
        intent.status,
        "committed"
      );

      assert.ok(intent.committedAt);

      assert.ok(intent.purgeAt);
    }
  );

  await test(
    "Commit outside transaction rejected",

    async () => {
      const publicId =
        await createUploaded();

      await assert.rejects(
        commitUploadIntents(
          [{ publicId }],
          null
        )
      );
    }
  );

  await test(
    "Transaction rollback preserves uploaded state",

    async () => {
      const publicId =
        await createUploaded();

      await assert.rejects(
        mongoose.connection.transaction(
          async (session) => {
            await commitUploadIntents(
              [{ publicId }],
              session
            );

            throw new Error(
              "Simulated database failure"
            );
          }
        )
      );

      assert.equal(
        (await getIntent(publicId))
          .status,

        "uploaded"
      );
    }
  );

  await test(
    "Committed intent cannot be abandoned",

    async () => {
      const publicId =
        await createUploaded();

      await commit(publicId);

      await abandonUploadIntent(
        publicId,

        "Simulated unknown commit result"
      );

      assert.equal(
        (await getIntent(publicId))
          .status,

        "committed"
      );
    }
  );

  await test(
    "Active upload lease protected",

    async () => {
      const publicId =
        await createUploaded();

      await recoverExpiredUploads();

      assert.equal(
        (await getIntent(publicId))
          .status,

        "uploaded"
      );

      assert.equal(
        await MediaCleanupJob.countDocuments(),

        0
      );
    }
  );

  await test(
    "Expired upload becomes recoverable",

    async () => {
      const publicId =
        await createUploaded();

      await expire(publicId);

      await recoverExpiredUploads();

      assert.equal(
        (await getIntent(publicId))
          .status,

        "recovery"
      );
    }
  );

  await test(
    "Expired upload cannot be committed",

    async () => {
      const publicId =
        await createUploaded();

      await expire(publicId);

      await assert.rejects(
        commit(publicId)
      );
    }
  );

  await test(
    "Recovery state cannot be committed",

    async () => {
      const publicId =
        await createUploaded();

      await abandonUploadIntent(
        publicId
      );

      await assert.rejects(
        commit(publicId)
      );
    }
  );

  await test(
    "Abandoned upload queues cleanup",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      const job =
        await MediaCleanupJob.findOne({
          publicId,
        });

      assert.equal(
        job.status,
        "pending"
      );
    }
  );

  await test(
    "Repeated recovery does not duplicate jobs",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      await expire(publicId);

      await recoverExpiredUploads();

      assert.equal(
        await MediaCleanupJob.countDocuments({
          publicId,
        }),

        1
      );
    }
  );

  await test(
    "Concurrent cleanup claims are exclusive",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      const jobs =
        await Promise.all([
          claimCleanupJob(),
          claimCleanupJob(),
        ]);

      assert.equal(
        jobs.filter(Boolean).length,

        1
      );
    }
  );

  await test(
    "Cleanup protects active upload",

    async () => {
      const publicId =
        await createUploaded();

      await enqueueMediaCleanup(
        publicId
      );

      const job =
        await claimCleanupJob();

      let called = false;

      await processCleanupJob(
        job,

        async () => {
          called = true;
        }
      );

      assert.equal(called, false);

      assert.equal(
        (
          await MediaCleanupJob
            .findById(job._id)
        ).status,

        "pending"
      );
    }
  );

  await test(
    "Cleanup protects referenced product image",

    async () => {
      const publicId =
        await createUploaded();

      await commit(publicId);

      // Raw isolated test fixture.
      // Bypass unrelated catalog validation.

      await Product.collection.insertOne({
        _id: objectId(),

        slug: randomUUID(),

        media: [
          { publicId },
        ],
      });

      await enqueueMediaCleanup(
        publicId
      );

      let called = false;

      await processCleanupJob(
        await claimCleanupJob(),

        async () => {
          called = true;
        }
      );

      assert.equal(called, false);
    }
  );

  await test(
    "Cleanup protects referenced variant image",

    async () => {
      const publicId =
        await createUploaded();

      await commit(publicId);

      await ProductVariant.collection
        .insertOne({
          _id: objectId(),

          sku: randomUUID(),

          image: {
            publicId,
          },
        });

      await enqueueMediaCleanup(
        publicId
      );

      let called = false;

      await processCleanupJob(
        await claimCleanupJob(),

        async () => {
          called = true;
        }
      );

      assert.equal(called, false);
    }
  );

  await test(
    "Cloud deletion failure schedules retry",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      const job =
        await claimCleanupJob();

      await processCleanupJob(
        job,

        async () => {
          throw new Error(
            "Simulated Cloudinary outage"
          );
        }
      );

      const saved =
        await MediaCleanupJob.findById(
          job._id
        );

      assert.equal(
        saved.status,
        "pending"
      );

      assert.ok(
        saved.nextAttemptAt >
        new Date()
      );

      assert.ok(saved.lastError);
    }
  );

  await test(
    "Successful retry completes recovery",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      const job =
        await claimCleanupJob();

      await processCleanupJob(
        job,

        async () => {
          throw new Error(
            "Temporary cloud failure"
          );
        }
      );

      await MediaCleanupJob.updateOne(
        {
          _id: job._id,
        },

        {
          $set: {
            nextAttemptAt: new Date(0),
          },
        }
      );

      const retry =
        await claimCleanupJob();

      await processCleanupJob(
        retry,

        async () => ({
          success: true,
        })
      );

      assert.equal(
        (
          await MediaCleanupJob
            .findById(job._id)
        ).status,

        "completed"
      );

      assert.equal(
        (await getIntent(publicId))
          .status,

        "cleaned"
      );
    }
  );

  await test(
    "Expired worker claim recoverable",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      const first =
        await claimCleanupJob();

      await MediaCleanupJob.updateOne(
        {
          _id: first._id,
        },

        {
          $set: {
            lockedUntil: new Date(0),
          },
        }
      );

      const second =
        await claimCleanupJob();

      assert.notEqual(
        first.lockToken,
        second.lockToken
      );
    }
  );

  await test(
    "Stale worker cannot process reclaimed job",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      const first =
        await claimCleanupJob();

      await MediaCleanupJob.updateOne(
        {
          _id: first._id,
        },

        {
          $set: {
            lockedUntil: new Date(0),
          },
        }
      );

      await claimCleanupJob();

      let called = false;

      await processCleanupJob(
        first,

        async () => {
          called = true;
        }
      );

      assert.equal(called, false);
    }
  );

  await test(
    "Late upload deletion rechecked",

    async () => {
      const publicId =
        await createUploaded();

      await makeRecoverable(
        publicId
      );

      await processCleanupJob(
        await claimCleanupJob(),

        async () => ({
          success: true,
        })
      );

      await expire(publicId);

      let deletedId = null;

      await recheckLateUploads(
        async (id) => {
          deletedId = id;
        }
      );

      assert.equal(
        deletedId,
        publicId
      );

      assert.ok(
        (await getIntent(publicId))
          .purgeAt
      );
    }
  );

  await test(
    "Abandoned batch intents recovered",

    async () => {
      const ids = [
        await createUploaded(),
        await createUploaded(),
        await createIntent(),
      ];

      for (const publicId of ids) {
        await makeRecoverable(
          publicId
        );
      }

      assert.equal(
        await MediaCleanupJob.countDocuments(),

        3
      );
    }
  );
};

try {
  await main();
} catch (error) {
  failed++;

  console.error(
    "Recovery test setup failed:",
    error.message
  );
} finally {
  try {
    if (
      mongoose.connection.readyState === 1 &&

      mongoose.connection.name ===
        databaseName &&

      /^mrt_[a-f0-9]{32}$/.test(
        databaseName
      )
    ) {
      await mongoose.connection
        .dropDatabase();

      console.log(
        "Temporary recovery database removed"
      );
    }
  } catch (error) {
    failed++;

    console.error(
      "Test database cleanup failed:",
      error.message
    );
  } finally {
    await mongoose.disconnect();
  }

  console.log(
    "\n========================================"
  );

  console.log(
    "MAITHILI MEDIA RECOVERY TEST REPORT"
  );

  console.log(`Passed: ${passed}`);

  console.log(`Failed: ${failed}`);

  console.log(
    `Total: ${passed + failed}`
  );

  console.log(
    "========================================"
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}
