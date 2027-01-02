import "dotenv/config";

import assert from "node:assert/strict";

import {
  randomUUID,
} from "node:crypto";

import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";

import User from "../models/User.js";
import Session from "../models/Session.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";
import MediaCleanupJob from "../models/MediaCleanupJob.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/tokenUtils.js";

import {
  COOKIE_NAMES,
} from "../utils/cookieUtils.js";

import {
  getMediaRootFolder,
} from "../config/mediaConfig.js";

import {
  isProductPublic,
} from "../services/catalogService.js";

const databaseName =
  `mit_${randomUUID().replaceAll("-", "")}`;

const BASE =
  "/api/v1/seller/products";

const origin = (
  process.env.CLIENT_URL ||
  "http://localhost:5173"
).split(",")[0].trim();

let passed = 0;
let failed = 0;

let seller;
let otherSeller;
let buyer;
let admin;

let category;
let subcategory;

const test = async (
  name,
  callback
) => {
  try {
    await callback();

    passed++;

    console.log(`PASS - ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL - ${name}`);

    console.error(
      error.message
    );
  }
};

const createAccount = async (
  role,
  label
) => {
  const user = await User.create({
    name: `Integration ${label}`,

    email:
      `${label}-${randomUUID()}@example.com`,

    password: "Integration@123456",

    role,

    accountStatus: "active",

    isEmailVerified: true,
  });

  const session = await Session.create({
    user: user._id,

    refreshTokenHash:
      hashRefreshToken(
        generateRefreshToken()
      ),

    expiresAt: new Date(
      Date.now() + 3600000
    ),
  });

  const token = generateAccessToken({
    userId: user._id,

    sessionId: session._id,
  });

  return {
    user,

    cookie:
        `${COOKIE_NAMES.ACCESS}=${token}`,
  };
};

const api = (
  account,
  method,
  path,
  body
) => {
  let req = request(app)[method](
    `${BASE}${path}`
  ).set("Origin", origin);

  if (account) {
    req = req.set(
      "Cookie",
      account.cookie
    );
  }

  if (body !== undefined) {
    req = req.send(body);
  }

  return req;
};

const expectStatus = (
  response,
  status
) => {
  assert.equal(
    response.status,

    status,

    JSON.stringify(response.body)
  );
};

const createImage = (
  product,
  index = 0
) => {
  const publicId =
    `${getMediaRootFolder()}/sellers/` +
    `${product.seller}/products/` +
    `${product._id}/gallery/` +
    randomUUID();

  return {
    type: "image",

    publicId,

    url:
      `https://res.cloudinary.com/` +
      `${process.env.CLOUDINARY_CLOUD_NAME}` +
      `/image/upload/v1234567890/` +
      `${publicId}.webp`,

    format: "webp",

    width: 1200,

    height: 1600,

    bytes: 150000,

    displayOrder: index,

    isPrimary: index === 0,
  };
};

const createFixture = async ({
  imageCount = 2,

  withVariant = true,

  status = "draft",
} = {}) => {
  const product = await Product.create({
    seller: seller.user._id,

    category: category._id,

    subcategory: subcategory._id,

    name: "Integration Test Saree",

    description:
      "Traditional silk saree for integration testing.",

    status,
  });

  product.media = Array.from(
    { length: imageCount },

    (_, index) =>
      createImage(
        product,
        index
      )
  );

  await product.save();

  let variant = null;

  if (withVariant) {
    variant =
      await ProductVariant.create({
        product: product._id,

        sku:
          `MIT-${randomUUID()}`.toUpperCase(),

        color: {
          name: "Maroon",
          hex: "#650F28",
        },

        size: "Free Size",

        mrp: 399900,

        sellingPrice: 249900,

        stock: 20,

        reservedStock: 0,

        isActive: true,

        isDefault: true,
      });
  }

  return {
    product,
    variant,
  };
};

const submit = (
  product,
  account = seller
) =>
  api(
    account,
    "post",
    `/${product._id}/submit`,
    {}
  );

const assertStatus = async (
  product,
  status
) => {
  const saved =
    await Product.findById(
      product._id
    );

  assert.equal(
    saved.status,
    status
  );

  return saved;
};

const assertGallery = async (
  product
) => {
  const saved =
    await Product.findById(
      product._id
    );

  const media = [...saved.media].sort(
    (a, b) =>
      a.displayOrder -
      b.displayOrder
  );

  assert.ok(media.length <= 8);

  assert.equal(
    media.filter(
      (item) => item.isPrimary
    ).length,
    media.length ? 1 : 0
  );

  if (media.length) {
    assert.equal(
      media[0].isPrimary,
      true
    );
  }

  media.forEach(
    (item, index) => {
      assert.equal(
        item.displayOrder,
        index
      );
    }
  );

  return saved;
};

const main = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error(
      "MONGO_URI is required"
    );
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME is required"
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
      "Unsafe test database connection"
    );
  }

  console.log(
    `Integration database: ${databaseName}`
  );

  await Promise.all([
    User.init(),
    Session.init(),
    Category.init(),
    Subcategory.init(),
    Product.init(),
    ProductVariant.init(),
    MediaCleanupJob.init(),
  ]);

  seller = await createAccount(
    "seller",
    "seller"
  );

  otherSeller = await createAccount(
    "seller",
    "other-seller"
  );

  buyer = await createAccount(
    "buyer",
    "buyer"
  );

  admin = await createAccount(
    "admin",
    "admin"
  );

  category = await Category.create({
    name: "Integration Sarees",
  });

  subcategory =
    await Subcategory.create({
      name: "Integration Silk",

      category: category._id,
    });

  // AUTHENTICATION

  await test(
    "Unauthenticated submission rejected",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await submit(product, null),
        401
      );
    }
  );

  await test(
    "Buyer submission rejected",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await submit(product, buyer),
        403
      );
    }
  );

  await test(
    "Admin seller-endpoint access rejected",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await submit(product, admin),
        403
      );
    }
  );

  await test(
    "Another seller cannot submit product",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await submit(
          product,
          otherSeller
        ),
        404
      );
    }
  );

  await test(
    "Another seller cannot access gallery",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await api(
          otherSeller,
          "get",
          `/${product._id}/media`
        ),
        404
      );
    }
  );

  await test(
    "Invalid product ID rejected",

    async () => {
      expectStatus(
        await api(
          seller,
          "post",
          "/invalid-id/submit",
          {}
        ),
        400
      );
    }
  );

  // SUBMISSION VALIDATION

  await test(
    "Complete product submitted",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await submit(product),
        200
      );

      const saved =
        await assertStatus(
          product,
          "pending"
        );

      assert.ok(saved.submittedAt);

      assert.equal(
        saved.publishedAt,
        null
      );
    }
  );

  await test(
    "Missing product images rejected",

    async () => {
      const { product } =
        await createFixture({
          imageCount: 0,
        });

      expectStatus(
        await submit(product),
        400
      );

      await assertStatus(
        product,
        "draft"
      );
    }
  );

  await test(
    "Missing primary image rejected",

    async () => {
      const { product } =
        await createFixture();

      product.media[0].isPrimary =
        false;

      await product.save();

      expectStatus(
        await submit(product),
        400
      );

      await assertStatus(
        product,
        "draft"
      );
    }
  );

  await test(
    "Multiple primary images rejected",

    async () => {
      const { product } =
        await createFixture();

      product.media[1].isPrimary =
        true;

      await product.save();

      expectStatus(
        await submit(product),
        400
      );
    }
  );

  await test(
    "Invalid gallery metadata rejected",

    async () => {
      const { product } =
        await createFixture();

      product.media[0].bytes = 0;

      await product.save();

      expectStatus(
        await submit(product),
        400
      );
    }
  );

  await test(
    "Missing variants rejected",

    async () => {
      const { product } =
        await createFixture({
          withVariant: false,
        });

      expectStatus(
        await submit(product),
        400
      );
    }
  );

  await test(
    "Inactive variant rejected",

    async () => {
      const {
        product,
        variant,
      } = await createFixture();

      variant.isActive = false;

      await variant.save();

      expectStatus(
        await submit(product),
        400
      );
    }
  );

  await test(
    "Missing default variant rejected",

    async () => {
      const {
        product,
        variant,
      } = await createFixture();

      variant.isDefault = false;

      await variant.save();

      expectStatus(
        await submit(product),
        400
      );
    }
  );

  await test(
    "Inactive category rejected",

    async () => {
      const { product } =
        await createFixture();

      await Category.updateOne(
        { _id: category._id },
        { $set: { isActive: false } }
      );

      try {
        expectStatus(
          await submit(product),
          400
        );
      } finally {
        await Category.updateOne(
          { _id: category._id },
          { $set: { isActive: true } }
        );
      }
    }
  );

  await test(
    "Inactive subcategory rejected",

    async () => {
      const { product } =
        await createFixture();

      await Subcategory.updateOne(
        { _id: subcategory._id },
        { $set: { isActive: false } }
      );

      try {
        expectStatus(
          await submit(product),
          400
        );
      } finally {
        await Subcategory.updateOne(
          { _id: subcategory._id },
          { $set: { isActive: true } }
        );
      }
    }
  );

  await test(
    "Rejected product resubmitted",

    async () => {
      const { product } =
        await createFixture({
          status: "rejected",
        });

      expectStatus(
        await submit(product),
        200
      );

      await assertStatus(
        product,
        "pending"
      );
    }
  );

  // PRODUCT STATUS PROTECTION

  await test(
    "Pending product details locked",

    async () => {
      const { product } =
        await createFixture({
          status: "pending",
        });

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}`,
          { name: "Changed Product" }
        ),
        409
      );
    }
  );

  await test(
    "Pending product variants locked",

    async () => {
      const {
        product,
        variant,
      } = await createFixture({
        status: "pending",
      });

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}/variants/${variant._id}`,
          { stock: 100 }
        ),
        409
      );
    }
  );

  await test(
    "Pending gallery locked",

    async () => {
      const { product } =
        await createFixture({
          status: "pending",
        });

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}/media/${product.media[1]._id}/primary`,
          {}
        ),
        409
      );
    }
  );

  await test(
    "Pending product hidden from public catalog",

    async () => {
      const { product } =
        await createFixture({
          status: "pending",
        });

      assert.equal(
        await isProductPublic(product),
        false
      );
    }
  );

  await test(
    "Direct status manipulation rejected",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}`,
          { status: "approved" }
        ),
        400
      );

      await assertStatus(
        product,
        "draft"
      );
    }
  );

  // GALLERY OPERATIONS

  await test(
    "Primary image change persists",

    async () => {
      const { product } =
        await createFixture();

      const target =
        product.media[1]._id;

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}/media/${target}/primary`,
          {}
        ),
        200
      );

      const saved =
        await assertGallery(product);

      const primary =
        saved.media.find(
          (item) => item.isPrimary
        );

      assert.equal(
        String(primary._id),
        String(target)
      );
    }
  );

  await test(
    "Gallery reorder persists",

    async () => {
      const { product } =
        await createFixture({
          imageCount: 3,
        });

      const mediaIds =
        product.media.map(
          (item) => String(item._id)
        ).reverse();

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}/media/reorder`,
          { mediaIds }
        ),
        200
      );

      const saved =
        await assertGallery(product);

      const actual =
        [...saved.media]
          .sort(
            (a, b) =>
              a.displayOrder -
              b.displayOrder
          )
          .map(
            (item) => String(item._id)
          );

      assert.deepEqual(
        actual,
        mediaIds
      );
    }
  );

  await test(
    "Duplicate reorder IDs rejected",

    async () => {
      const { product } =
        await createFixture();

      const id = String(
        product.media[0]._id
      );

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}/media/reorder`,
          { mediaIds: [id, id] }
        ),
        400
      );
    }
  );

  await test(
    "Invalid media ID rejected",

    async () => {
      const { product } =
        await createFixture();

      expectStatus(
        await api(
          seller,
          "patch",
          `/${product._id}/media/invalid/primary`,
          {}
        ),
        400
      );
    }
  );

  // CONCURRENT OPERATIONS

  await test(
    "Concurrent submissions remain consistent",

    async () => {
      const { product } =
        await createFixture();

      const responses =
        await Promise.all([
          submit(product),
          submit(product),
        ]);

      const statuses =
        responses.map(
          (response) =>
            response.status
        ).sort();

      assert.deepEqual(
        statuses,
        [200, 409]
      );

      await assertStatus(
        product,
        "pending"
      );
    }
  );

  await test(
    "Concurrent primary changes preserve gallery",

    async () => {
      const { product } =
        await createFixture({
          imageCount: 3,
        });

      const responses =
        await Promise.all(
          [1, 2].map(
            (index) =>
              api(
                seller,
                "patch",
                `/${product._id}/media/${product.media[index]._id}/primary`,
                {}
              )
          )
        );

      for (
        const response of responses
      ) {
        assert.ok(
          [200, 409].includes(
            response.status
          ),

          JSON.stringify(
            response.body
          )
        );
      }

      assert.ok(
        responses.some(
          (response) =>
            response.status === 200
        )
      );

      await assertGallery(product);
    }
  );

  await test(
    "Submission and primary change remain consistent",

    async () => {
      const { product } =
        await createFixture();

      const [
        submission,
        mediaUpdate,
      ] = await Promise.all([
        submit(product),

        api(
          seller,
          "patch",
          `/${product._id}/media/${product.media[1]._id}/primary`,
          {}
        ),
      ]);

      expectStatus(
        submission,
        200
      );

      assert.ok(
        [200, 409].includes(
          mediaUpdate.status
        )
      );

      await assertStatus(
        product,
        "pending"
      );

      await assertGallery(product);
    }
  );
};

try {
  await main();
} catch (error) {
  failed++;

  console.error(
    "Integration setup failed:",
    error.message
  );
} finally {
  try {
    if (
      mongoose.connection.readyState === 1 &&

      mongoose.connection.name ===
        databaseName &&

      /^mit_[a-f0-9]{32}$/.test(
        databaseName
      )
    ) {
      await mongoose.connection
        .dropDatabase();

      console.log(
        "Temporary test database removed"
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
    "MAITHILI INTEGRATION TEST REPORT"
  );

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total: ${passed + failed}`);

  console.log(
    "========================================"
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}
