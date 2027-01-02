import "dotenv/config";

import mongoose from "mongoose";

const migrate = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error(
      "MONGO_URI is missing"
    );
  }

  await mongoose.connect(
    process.env.MONGO_URI,
    {
      autoIndex: false,
      autoCreate: false,
    }
  );

  const db = mongoose.connection.db;

  console.log(
    "Connected database:",
    db.databaseName
  );

  const collectionName =
    "productvariants";

  const exists = await db
    .listCollections({
      name: collectionName,
    })
    .hasNext();

  if (!exists) {
    await db.createCollection(
      collectionName
    );
  }

  const collection =
    db.collection(collectionName);

  const indexes =
    await collection.indexes();

  console.log(
    "Existing indexes:",
    indexes.map((index) => index.name)
  );

  const duplicateSkus =
    await collection.aggregate([
      {
        $match: {
          sku: {
            $type: "string",
            $regex: /\S/,
          },
        },
      },
      {
        $group: {
          _id: "$sku",
          count: {
            $sum: 1,
          },
        },
      },
      {
        $match: {
          count: {
            $gt: 1,
          },
        },
      },
      {
        $limit: 10,
      },
    ]).toArray();

  if (duplicateSkus.length) {
    throw new Error(
      "Duplicate SKUs found. Resolve them before migration."
    );
  }

  const invalidSkus =
    await collection.countDocuments({
      sku: {
        $type: "string",
        $regex: /\S/,
        $not: /^[A-Z0-9_-]{3,80}$/,
      },
    });

  if (invalidSkus > 0) {
    throw new Error(
      "Invalid existing SKU values found. Review them before migration."
    );
  }

  const oldIndex = indexes.find(
    (index) =>
      index.name === "sku_1" &&
      index.key.sku === 1 &&
      Object.keys(index.key).length === 1
  );

  const newIndex = indexes.find(
    (index) =>
      index.name ===
      "sku_optional_unique"
  );

  if (
    newIndex &&
    (
      !newIndex.unique ||
      newIndex.key.sku !== 1 ||
      Object.keys(newIndex.key).length !== 1 ||
      newIndex.partialFilterExpression
        ?.sku?.$type !== "string"
    )
  ) {
    throw new Error(
      "Unexpected optional SKU index configuration"
    );
  }


  if (oldIndex) {
    await collection.dropIndex(
      oldIndex.name
    );

    console.log(
      "Old SKU index removed"
    );
  }

  const normalized =
    await collection.updateMany(
      {
        $or: [
          {
            sku: {
              $type: "null",
            },
          },
          {
            sku: {
              $type: "string",
              $regex: /^\s*$/,
            },
          },
        ],
      },
      {
        $unset: {
          sku: "",
        },
      }
    );

  console.log(
    "Empty SKUs normalized:",
    normalized.modifiedCount
  );

  await collection.createIndex(
    {
      sku: 1,
    },
    {
      name: "sku_optional_unique",

      unique: true,

      partialFilterExpression: {
        sku: {
          $type: "string",
        },
      },
    }
  );

  console.log(
    "Optional SKU unique index ready"
  );

  console.log(
    "SKU migration completed successfully"
  );
};

try {
  await migrate();
} catch (error) {
  console.error(
    "SKU migration failed:",
    error.message
  );

  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
