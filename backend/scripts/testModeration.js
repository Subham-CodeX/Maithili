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

import ProductModerationLog
  from "../models/ProductModerationLog.js";

const databaseName =
  `mmt_${randomUUID().replaceAll("-", "")}`;

const BASE =
  "/api/v1/seller/products";

const ADMIN_BASE =
  "/api/v1/admin/products";

const REJECTION_REASON =
  "Please improve product information and fabric details.";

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
let secondAdmin;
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
      error.stack || error.message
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
  body,
  base = BASE
) => {
  let req = request(app)[method](
    `${base}${path}`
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


const adminApi = (
  account,
  method,
  path,
  body
) =>
  api(
    account,
    method,
    path,
    body,
    ADMIN_BASE
  );

const getSavedProduct = async (
  product
) => {
  const saved =
    await Product.findById(
      product._id
    );

  assert.ok(
    saved,
    "Product must exist"
  );

  return saved;
};

const getVersion = async (
  product
) => {
  const saved =
    await getSavedProduct(product);

  return saved.__v;
};

const createPendingFixture =
  async () => {
    const fixture =
      await createFixture();

    expectStatus(
      await submit(fixture.product),
      200
    );

    fixture.product =
      await assertStatus(
        fixture.product,
        "pending"
      );

    return fixture;
  };

const approve = async (
  product,
  account = admin,
  expectedVersion
) =>
  adminApi(
    account,
    "post",
    `/${product._id}/approve`,
    {
      expectedVersion:
        expectedVersion ??
        await getVersion(product),
    }
  );

const reject = async (
  product,
  account = admin,
  expectedVersion,
  reason = REJECTION_REASON
) =>
  adminApi(
    account,
    "post",
    `/${product._id}/reject`,
    {
      expectedVersion:
        expectedVersion ??
        await getVersion(product),

      reason,
    }
  );

const createRejectedFixture =
  async () => {
    const fixture =
      await createPendingFixture();

    expectStatus(
      await reject(fixture.product),
      200
    );

    fixture.product =
      await assertStatus(
        fixture.product,
        "rejected"
      );

    return fixture;
  };

const history = (
  product,
  account = seller,
  query = ""
) =>
  api(
    account,
    "get",
    `/${product._id}/moderation-history${query}`
  );

const getLogs = (product) =>
  ProductModerationLog.find({
    product: product._id,
  }).sort({
    createdAt: -1,
    _id: -1,
  }).lean();

const assertLogCount = async (
  product,
  expected
) => {
  const count =
    await ProductModerationLog
      .countDocuments({
        product: product._id,
      });

  assert.equal(count, expected);
};

const createVariantApi = (
  product,
  extra = {}
) =>
  api(
    seller,
    "post",
    `/${product._id}/variants`,
    {
      color: {
        name: "Blue",
        hex: "#0000FF",
      },

      size: "Free Size",

      mrp: 399900,

      sellingPrice: 249900,

      stock: 20,

      ...extra,
    }
  );

const updateVariantApi = (
  product,
  variant,
  data
) =>
  api(
    seller,
    "patch",
    `/${product._id}/variants/${variant._id}`,
    data
  );

const assertMissingSku = async (
  variantId
) => {
  const saved =
    await ProductVariant.collection
      .findOne({
        _id: new mongoose.Types.ObjectId(
          String(variantId)
        ),
      });

  assert.ok(saved);

  assert.equal(
    Object.hasOwn(saved, "sku"),
    false,

    "Missing SKU must not be stored as an empty string or null"
  );
};

const assertRaceResult = (
  responses
) => {
  const statuses = responses
    .map((response) => response.status)
    .sort((a, b) => a - b);

  assert.deepEqual(
    statuses,
    [200, 409],

    JSON.stringify(
      responses.map(
        (response) => response.body
      )
    )
  );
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
    ProductModerationLog.init(),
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

  secondAdmin = await createAccount(
    "admin",
    "second-admin"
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

  
// ============================================
// GROUP 1 — OPTIONAL SKU
// ============================================

await test(
  "SKU 01 - Create variant without SKU",
  async () => {
    const { product } =
      await createFixture({
        withVariant: false,
      });

    const response =
      await createVariantApi(product);

    expectStatus(response, 201);

    await assertMissingSku(
      response.body.data._id
    );
  }
);

await test(
  "SKU 02 - Create variant with blank SKU",
  async () => {
    const { product } =
      await createFixture({
        withVariant: false,
      });

    const response =
      await createVariantApi(
        product,
        { sku: "   " }
      );

    expectStatus(response, 201);

    await assertMissingSku(
      response.body.data._id
    );
  }
);

await test(
  "SKU 03 - Multiple missing SKUs accepted",
  async () => {
    const { product } =
      await createFixture({
        withVariant: false,
      });

    for (let index = 0; index < 3; index++) {
      const response =
        await createVariantApi(
          product,
          {
            color: {
              name: `Colour ${index}`,
              hex: "#650F28",
            },
          }
        );

      expectStatus(response, 201);

      await assertMissingSku(
        response.body.data._id
      );
    }

    assert.equal(
      await ProductVariant.countDocuments({
        product: product._id,
      }),
      3
    );
  }
);

await test(
  "SKU 04 - Valid SKU accepted",
  async () => {
    const { product } =
      await createFixture();

    const sku =
      `MMT-${randomUUID()}`.toUpperCase();

    const response =
      await createVariantApi(
        product,
        { sku }
      );

    expectStatus(response, 201);

    assert.equal(
      response.body.data.sku,
      sku
    );
  }
);

await test(
  "SKU 05 - Duplicate SKU rejected",
  async () => {
    const { product, variant } =
      await createFixture();

    const other =
      await createFixture();

    expectStatus(
      await createVariantApi(
        other.product,
        {
          sku: variant.sku,
        }
      ),
      409
    );

    assert.equal(
      await ProductVariant.countDocuments({
        sku: variant.sku,
      }),
      1
    );
  }
);

await test(
  "SKU 06 - Invalid SKU format rejected",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await createVariantApi(
        product,
        { sku: "INVALID SKU@123" }
      ),
      400
    );
  }
);

await test(
  "SKU 07 - Short SKU rejected",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await createVariantApi(
        product,
        { sku: "AB" }
      ),
      400
    );
  }
);

await test(
  "SKU 08 - Lowercase SKU normalized",
  async () => {
    const { product } =
      await createFixture();

    const sku =
      `mmt-${randomUUID()}`;

    const response =
      await createVariantApi(
        product,
        { sku }
      );

    expectStatus(response, 201);

    assert.equal(
      response.body.data.sku,
      sku.toUpperCase()
    );

    expectStatus(
      await createVariantApi(
        product,
        {
          sku: sku.toUpperCase(),
        }
      ),
      409
    );
  }
);

await test(
  "SKU 09 - Existing SKU can be removed",
  async () => {
    const { product, variant } =
      await createFixture();

    expectStatus(
      await updateVariantApi(
        product,
        variant,
        { sku: "" }
      ),
      200
    );

    await assertMissingSku(
      variant._id
    );

    const saved =
      await ProductVariant.findById(
        variant._id
      );

    assert.equal(
      saved.stock,
      variant.stock
    );

    assert.equal(
      saved.sellingPrice,
      variant.sellingPrice
    );
  }
);

await test(
  "SKU 10 - Removed SKU can be reused",
  async () => {
    const { product, variant } =
      await createFixture();

    const oldSku = variant.sku;

    expectStatus(
      await updateVariantApi(
        product,
        variant,
        { sku: null }
      ),
      200
    );

    await assertMissingSku(
      variant._id
    );

    expectStatus(
      await createVariantApi(
        product,
        { sku: oldSku }
      ),
      201
    );
  }
);

await test(
  "SKU 11 - Inventory update preserves SKU",
  async () => {
    const { product, variant } =
      await createFixture();

    expectStatus(
      await updateVariantApi(
        product,
        variant,
        { stock: 45 }
      ),
      200
    );

    const saved =
      await ProductVariant.findById(
        variant._id
      );

    assert.equal(
      saved.sku,
      variant.sku
    );

    assert.equal(
      saved.stock,
      45
    );
  }
);

await test(
  "SKU 12 - Product without SKU can be submitted",
  async () => {
    const { product } =
      await createFixture({
        withVariant: false,
      });

    expectStatus(
      await createVariantApi(product),
      201
    );

    expectStatus(
      await submit(product),
      200
    );

    await assertStatus(
      product,
      "pending"
    );

    expectStatus(
      await approve(product),
      200
    );

    await assertStatus(
      product,
      "approved"
    );
  }
);


};

try {
  await main();
// ============================================
// GROUP 2 — ADMIN AUTHORIZATION
// ============================================

await test(
  "AUTH 01 - Unauthenticated moderation rejected",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await approve(product, null),
      401
    );

    await assertLogCount(product, 0);
  }
);

await test(
  "AUTH 02 - Buyer moderation rejected",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await approve(product, buyer),
      403
    );

    await assertLogCount(product, 0);
  }
);

await test(
  "AUTH 03 - Seller moderation rejected",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await reject(product, seller),
      403
    );

    await assertLogCount(product, 0);
  }
);

await test(
  "AUTH 04 - Administrator can access moderation",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await adminApi(
        admin,
        "get",
        "/stats"
      ),
      200
    );

    expectStatus(
      await adminApi(
        admin,
        "get",
        "/?status=pending"
      ),
      200
    );

    expectStatus(
      await adminApi(
        admin,
        "get",
        `/${product._id}`
      ),
      200
    );

    expectStatus(
      await approve(product),
      200
    );
  }
);

await test(
  "AUTH 05 - Invalid product ID rejected",
  async () => {
    expectStatus(
      await adminApi(
        admin,
        "post",
        "/invalid-id/approve",
        {
          expectedVersion: 0,
        }
      ),
      400
    );
  }
);

await test(
  "AUTH 06 - Nonexistent product rejected",
  async () => {
    const id =
      new mongoose.Types.ObjectId();

    expectStatus(
      await adminApi(
        admin,
        "post",
        `/${id}/approve`,
        {
          expectedVersion: 0,
        }
      ),
      404
    );
  }
);


// ============================================
// GROUP 3 — MODERATION DECISIONS
// ============================================

await test(
  "MOD 01 - Approve pending product",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await approve(product),
      200
    );

    await assertStatus(
      product,
      "approved"
    );

    await assertLogCount(product, 1);
  }
);

await test(
  "MOD 02 - Reject pending product",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await reject(product),
      200
    );

    await assertStatus(
      product,
      "rejected"
    );

    await assertLogCount(product, 1);
  }
);

await test(
  "MOD 03 - Rejection reason required",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await adminApi(
        admin,
        "post",
        `/${product._id}/reject`,
        {
          expectedVersion:
            await getVersion(product),
        }
      ),
      400
    );

    await assertStatus(
      product,
      "pending"
    );

    await assertLogCount(product, 0);
  }
);

await test(
  "MOD 04 - Invalid rejection reason rejected",
  async () => {
    const { product } =
      await createPendingFixture();

    for (const reason of [
      "",
      "Short",
      " ".repeat(20),
      "A".repeat(1001),
      123,
    ]) {
      expectStatus(
        await reject(
          product,
          admin,
          undefined,
          reason
        ),
        400
      );
    }

    await assertLogCount(product, 0);

    await assertStatus(
      product,
      "pending"
    );
  }
);

await test(
  "MOD 05 - Draft cannot be approved",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await approve(product),
      404
    );

    await assertStatus(
      product,
      "draft"
    );
  }
);

await test(
  "MOD 06 - Draft cannot be rejected",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await reject(product),
      404
    );

    await assertLogCount(product, 0);
  }
);

await test(
  "MOD 07 - Repeated approval rejected",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await approve(product),
      200
    );

    expectStatus(
      await approve(product),
      409
    );

    await assertLogCount(product, 1);
  }
);

await test(
  "MOD 08 - Repeated rejection rejected",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await reject(product),
      409
    );

    await assertLogCount(product, 1);
  }
);

await test(
  "MOD 09 - Approval timestamps saved",
  async () => {
    const { product } =
      await createPendingFixture();

    expectStatus(
      await approve(product),
      200
    );

    const saved =
      await assertStatus(
        product,
        "approved"
      );

    assert.ok(saved.submittedAt);
    assert.ok(saved.reviewedAt);
    assert.ok(saved.publishedAt);

    assert.ok(
      saved.reviewedAt >=
        saved.submittedAt
    );

    assert.equal(
      saved.reviewedAt.getTime(),
      saved.publishedAt.getTime()
    );

    assert.equal(
      String(saved.reviewedBy),
      String(admin.user._id)
    );

    assert.equal(
      saved.rejectionReason,
      ""
    );
  }
);

await test(
  "MOD 10 - Rejection feedback saved",
  async () => {
    const { product } =
      await createRejectedFixture();

    const saved =
      await getSavedProduct(product);

    assert.equal(
      saved.rejectionReason,
      REJECTION_REASON
    );

    assert.ok(saved.reviewedAt);

    assert.equal(
      saved.publishedAt,
      null
    );

    const logs =
      await getLogs(product);

    assert.equal(
      logs[0].reason,
      REJECTION_REASON
    );

    assert.equal(
      logs[0].action,
      "rejected"
    );
  }
);


// ============================================
// GROUP 4 — SELLER MODERATION HISTORY
// ============================================

await test(
  "HISTORY 01 - Owner can access history",
  async () => {
    const { product } =
      await createRejectedFixture();

    const response =
      await history(product);

    expectStatus(response, 200);

    assert.equal(
      response.body.data.history.length,
      1
    );

    assert.equal(
      response.body.data.history[0].action,
      "rejected"
    );

    expectStatus(
      await adminApi(
        admin,
        "get",
        `/${product._id}/history`
      ),
      200
    );
  }
);

await test(
  "HISTORY 02 - Other seller cannot access history",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await history(
        product,
        otherSeller
      ),
      404
    );
  }
);

await test(
  "HISTORY 03 - Unauthenticated history rejected",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await history(product, null),
      401
    );
  }
);

await test(
  "HISTORY 04 - Buyer history access rejected",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await history(product, buyer),
      403
    );
  }
);

await test(
  "HISTORY 05 - Administrator seller endpoint rejected",
  async () => {
    const { product } =
      await createFixture();

    expectStatus(
      await history(product, admin),
      403
    );
  }
);

await test(
  "HISTORY 06 - Empty history supported",
  async () => {
    const { product } =
      await createFixture();

    const response =
      await history(product);

    expectStatus(response, 200);

    assert.deepEqual(
      response.body.data.history,
      []
    );

    assert.equal(
      response.body.data.pagination.total,
      0
    );
  }
);

await test(
  "HISTORY 07 - Newest decision appears first",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await submit(product),
      200
    );

    expectStatus(
      await approve(product),
      200
    );

    const response =
      await history(product);

    expectStatus(response, 200);

    assert.deepEqual(
      response.body.data.history.map(
        (entry) => entry.action
      ),
      ["approved", "rejected"]
    );
  }
);

await test(
  "HISTORY 08 - Pagination works",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await submit(product),
      200
    );

    expectStatus(
      await approve(product),
      200
    );

    const first =
      await history(
        product,
        seller,
        "?page=1&limit=1"
      );

    const second =
      await history(
        product,
        seller,
        "?page=2&limit=1"
      );

    expectStatus(first, 200);
    expectStatus(second, 200);

    assert.equal(
      first.body.data.pagination.total,
      2
    );

    assert.equal(
      first.body.data.pagination.totalPages,
      2
    );

    assert.equal(
      first.body.data.history[0].action,
      "approved"
    );

    assert.equal(
      second.body.data.history[0].action,
      "rejected"
    );
  }
);

await test(
  "HISTORY 09 - Invalid pagination rejected",
  async () => {
    const { product } =
      await createFixture();

    for (const query of [
      "?page=0",
      "?page=-1",
      "?page=abc",
      "?page=1.5",
      "?limit=0",
      "?limit=51",
    ]) {
      expectStatus(
        await history(
          product,
          seller,
          query
        ),
        400
      );
    }
  }
);

await test(
  "HISTORY 10 - Administrator information excluded",
  async () => {
    const { product } =
      await createRejectedFixture();

    const response =
      await history(product);

    expectStatus(response, 200);

    const entry =
      response.body.data.history[0];

    for (const field of [
      "admin",
      "adminId",
      "reviewedBy",
      "email",
      "productVersion",
    ]) {
      assert.equal(
        Object.hasOwn(entry, field),
        false
      );
    }

    assert.ok(
      !JSON.stringify(entry).includes(
        admin.user.email
      )
    );
  }
);



// ============================================
// GROUP 5 — CORRECTION AND RESUBMISSION
// ============================================

await test(
  "RESUBMIT 01 - Rejected product can be edited",
  async () => {
    const { product } =
      await createRejectedFixture();

    const name =
      "Corrected Traditional Silk Saree";

    expectStatus(
      await api(
        seller,
        "patch",
        `/${product._id}`,
        { name }
      ),
      200
    );

    const saved =
      await assertStatus(
        product,
        "rejected"
      );

    assert.equal(saved.name, name);
  }
);

await test(
  "RESUBMIT 02 - Rejected variant can be edited",
  async () => {
    const { product, variant } =
      await createRejectedFixture();

    expectStatus(
      await updateVariantApi(
        product,
        variant,
        {
          stock: 50,
          sku: "",
        }
      ),
      200
    );

    const saved =
      await ProductVariant.findById(
        variant._id
      );

    assert.equal(saved.stock, 50);

    await assertMissingSku(
      variant._id
    );
  }
);

await test(
  "RESUBMIT 03 - Invalid product cannot be resubmitted",
  async () => {
    const { product } =
      await createRejectedFixture();

    // Simulate invalid gallery state
    // without contacting Cloudinary.

    await Product.collection.updateOne(
      {
        _id: product._id,
      },
      {
        $set: {
          media: [],
        },
      }
    );

    expectStatus(
      await submit(product),
      400
    );

    await assertStatus(
      product,
      "rejected"
    );

    await assertLogCount(product, 1);
  }
);

await test(
  "RESUBMIT 04 - Corrected product can be resubmitted",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await api(
        seller,
        "patch",
        `/${product._id}`,
        {
          description:
            "Corrected silk saree with complete fabric and care information.",
        }
      ),
      200
    );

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

await test(
  "RESUBMIT 05 - Current rejection reason cleared",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await submit(product),
      200
    );

    const saved =
      await assertStatus(
        product,
        "pending"
      );

    assert.equal(
      saved.rejectionReason,
      ""
    );

    assert.equal(
      saved.reviewedAt,
      null
    );

    assert.equal(
      saved.reviewedBy,
      null
    );

    assert.equal(
      saved.publishedAt,
      null
    );
  }
);

await test(
  "RESUBMIT 06 - Previous rejection history preserved",
  async () => {
    const { product } =
      await createRejectedFixture();

    const before =
      await getLogs(product);

    expectStatus(
      await submit(product),
      200
    );

    const after =
      await getLogs(product);

    assert.deepEqual(
      after,
      before
    );
  }
);

await test(
  "RESUBMIT 07 - Resubmitted product can be approved",
  async () => {
    const { product } =
      await createRejectedFixture();

    expectStatus(
      await submit(product),
      200
    );

    expectStatus(
      await approve(
        product,
        secondAdmin
      ),
      200
    );

    await assertStatus(
      product,
      "approved"
    );

    const logs =
      await getLogs(product);

    assert.equal(logs.length, 2);

    assert.equal(
      logs[0].action,
      "approved"
    );

    assert.equal(
      logs[1].action,
      "rejected"
    );

    assert.equal(
      String(logs[0].admin),
      String(secondAdmin.user._id)
    );
  }
);

await test(
  "RESUBMIT 08 - Approved product remains locked",
  async () => {
    const { product, variant } =
      await createPendingFixture();

    expectStatus(
      await approve(product),
      200
    );

    expectStatus(
      await api(
        seller,
        "patch",
        `/${product._id}`,
        {
          name: "Unauthorized change",
        }
      ),
      409
    );

    expectStatus(
      await updateVariantApi(
        product,
        variant,
        {
          stock: 100,
        }
      ),
      409
    );

    expectStatus(
      await api(
        seller,
        "patch",
        `/${product._id}/media/${product.media[0]._id}/primary`,
        {}
      ),
      409
    );

    await assertStatus(
      product,
      "approved"
    );
  }
);


// ============================================
// GROUP 6 — CONCURRENT MODERATION
// ============================================

await test(
  "RACE 01 - Concurrent approvals",
  async () => {
    const { product } =
      await createPendingFixture();

    const version =
      await getVersion(product);

    const responses =
      await Promise.all([
        approve(
          product,
          admin,
          version
        ),

        approve(
          product,
          secondAdmin,
          version
        ),
      ]);

    assertRaceResult(responses);

    await assertStatus(
      product,
      "approved"
    );

    await assertLogCount(product, 1);

    console.log(
      "  Concurrent approval:",
      responses.map((r) => r.status)
    );
  }
);

await test(
  "RACE 02 - Concurrent rejections",
  async () => {
    const { product } =
      await createPendingFixture();

    const version =
      await getVersion(product);

    const reasons = [
      "Administrator A requests improved images.",
      "Administrator B requests improved description.",
    ];

    const responses =
      await Promise.all([
        reject(
          product,
          admin,
          version,
          reasons[0]
        ),

        reject(
          product,
          secondAdmin,
          version,
          reasons[1]
        ),
      ]);

    assertRaceResult(responses);

    const winner =
      responses.findIndex(
        (r) => r.status === 200
      );

    const saved =
      await assertStatus(
        product,
        "rejected"
      );

    assert.equal(
      saved.rejectionReason,
      reasons[winner]
    );

    await assertLogCount(product, 1);

    const logs =
      await getLogs(product);

    assert.equal(
      logs[0].reason,
      reasons[winner]
    );
  }
);

await test(
  "RACE 03 - Concurrent approval and rejection",
  async () => {
    const { product } =
      await createPendingFixture();

    const version =
      await getVersion(product);

    const responses =
      await Promise.all([
        approve(
          product,
          admin,
          version
        ),

        reject(
          product,
          secondAdmin,
          version
        ),
      ]);

    assertRaceResult(responses);

    const expectedStatus =
      responses[0].status === 200
        ? "approved"
        : "rejected";

    await assertStatus(
      product,
      expectedStatus
    );

    await assertLogCount(product, 1);

    const logs =
      await getLogs(product);

    assert.equal(
      logs[0].action,
      expectedStatus
    );

    console.log(
      "  Approval vs rejection:",
      responses.map((r) => r.status)
    );
  }
);

await test(
  "RACE 04 - Concurrent resubmissions",
  async () => {
    const { product } =
      await createRejectedFixture();

    const responses =
      await Promise.all([
        submit(product),
        submit(product),
      ]);

    assertRaceResult(responses);

    await assertStatus(
      product,
      "pending"
    );

    await assertLogCount(product, 1);
  }
);

await test(
  "RACE 05 - Stale moderation version rejected",
  async () => {
    const { product } =
      await createPendingFixture();

    const oldVersion =
      await getVersion(product);

    expectStatus(
      await reject(
        product,
        admin,
        oldVersion
      ),
      200
    );

    expectStatus(
      await submit(product),
      200
    );

    const newVersion =
      await getVersion(product);

    assert.ok(
      newVersion > oldVersion
    );

    expectStatus(
      await approve(
        product,
        secondAdmin,
        oldVersion
      ),
      409
    );

    await assertStatus(
      product,
      "pending"
    );

    await assertLogCount(product, 1);

    expectStatus(
      await approve(
        product,
        secondAdmin,
        newVersion
      ),
      200
    );

    await assertLogCount(product, 2);
  }
);


// ============================================
// GROUP 7 — DATABASE CONSISTENCY
// ============================================

await test(
  "DB 01 - Exactly one log per successful decision",
  async () => {
    const { product } =
      await createPendingFixture();

    const version =
      await getVersion(product);

    expectStatus(
      await approve(
        product,
        admin,
        version
      ),
      200
    );

    const logs =
      await getLogs(product);

    assert.equal(logs.length, 1);

    const log = logs[0];

    assert.equal(
      String(log.product),
      String(product._id)
    );

    assert.equal(
      String(log.seller),
      String(seller.user._id)
    );

    assert.equal(
      String(log.admin),
      String(admin.user._id)
    );

    assert.equal(
      log.previousStatus,
      "pending"
    );

    assert.equal(
      log.newStatus,
      "approved"
    );

    assert.equal(
      log.productVersion,
      version
    );

    assert.equal(
      log.productName,
      product.name
    );
  }
);

await test(
  "DB 02 - Failed approval creates no log",
  async () => {
    const { product } =
      await createPendingFixture();

    const before =
      await getSavedProduct(product);

    // Make a required dependency invalid
    // after the seller submits the product.

    await Category.updateOne(
      {
        _id: category._id,
      },
      {
        $set: {
          isActive: false,
        },
      }
    );

    try {
      const response =
        await approve(product);

      assert.ok(
        [400, 409].includes(
          response.status
        ),

        JSON.stringify(response.body)
      );

      const after =
        await assertStatus(
          product,
          "pending"
        );

      assert.equal(
        after.__v,
        before.__v
      );

      assert.equal(
        after.reviewedAt,
        null
      );

      assert.equal(
        after.publishedAt,
        null
      );

      await assertLogCount(product, 0);
    } finally {
      await Category.updateOne(
        {
          _id: category._id,
        },
        {
          $set: {
            isActive: true,
          },
        }
      );
    }
  }
);

await test(
  "DB 03 - Rejected product remains nonpublic",
  async () => {
    const { product } =
      await createRejectedFixture();

    const saved =
      await getSavedProduct(product);

    assert.equal(
      await isProductPublic(saved),
      false
    );

    assert.equal(
      saved.publishedAt,
      null
    );
  }
);

await test(
  "DB 04 - Approved product becomes catalog eligible",
  async () => {
    const { product } =
      await createPendingFixture();

    assert.equal(
      await isProductPublic(product),
      false
    );

    expectStatus(
      await approve(product),
      200
    );

    const saved =
      await getSavedProduct(product);

    assert.equal(
      await isProductPublic(saved),
      true
    );
  }
);


} catch (error) {
  failed++;

  console.error(
    "Moderation test setup failed:",
    error.stack || error.message
  );
} finally {
  try {
    await test(
      "DB 05 - Temporary test database removed safely",
      async () => {
        assert.equal(
          mongoose.connection.readyState,
          1,

          "Test database connection unavailable"
        );

        assert.equal(
          mongoose.connection.name,
          databaseName,

          "Unsafe database connection"
        );

        assert.match(
          databaseName,
          /^mmt_[a-f0-9]{32}$/,

          "Invalid temporary database name"
        );

        await mongoose.connection
          .dropDatabase();

        console.log(
          "  Temporary moderation database removed"
        );
      }
    );
  } finally {
    await mongoose.disconnect();
  }

  console.log(
    "\n========================================"
  );

  console.log(
    "MAITHILI MODERATION TEST REPORT"
  );

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total: ${passed + failed}`);

  console.log(
    "========================================"
  );

  if (
    failed > 0 ||
    passed !== 56
  ) {
    process.exitCode = 1;
  }
}