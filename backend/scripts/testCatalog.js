import "dotenv/config";

import mongoose from "mongoose";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";

import {
  ROLES,
  ACCOUNT_STATUS,
} from "../config/authConfig.js";

import {
  PRODUCT_STATUS,
} from "../config/catalogConfig.js";

import {
  validateCategorySelection,
  getOwnedProduct,
  getOwnedVariant,
  getProductSummary,
  isProductPublic,
  validateProductForSubmission,
} from "../services/catalogService.js";

import {
  createSlug,
} from "../utils/slugUtils.js";

let passed = 0;
let failed = 0;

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

    console.error(
      `FAIL - ${name}`
    );

    console.error(
      `       ${error.message}`
    );
  }
};

const testCatalog = async () => {
  const databaseName =
    `mct_${
        randomUUID().replaceAll("-", "")
    }`;

  let connected = false;

  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing"
      );
    }

    await mongoose.connect(
      process.env.MONGO_URI,

      {
        dbName: databaseName,
      }
    );

    connected = true;

    if (
      mongoose.connection.name !==
      databaseName
    ) {
      throw new Error(
        "Unsafe test database connection"
      );
    }

    console.log(
      `Test database: ${databaseName}`
    );

    await Promise.all([
      User.init(),
      Category.init(),
      Subcategory.init(),
      Product.init(),
      ProductVariant.init(),
    ]);

    const seller = await User.create({
      name: "Catalog Test Seller",
      email: "catalog-seller@example.com",
      password: "TestCatalog@123456",
      role: ROLES.SELLER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      isEmailVerified: true,
    });

    const secondSeller =
      await User.create({
        name: "Second Test Seller",
        email: "second-seller@example.com",
        password: "TestCatalog@123456",
        role: ROLES.SELLER,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
        isEmailVerified: true,
      });

    const buyer = await User.create({
      name: "Catalog Test Buyer",
      email: "catalog-buyer@example.com",
      password: "TestCatalog@123456",
      role: ROLES.BUYER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      isEmailVerified: true,
    });

    const category = await Category.create({
      name: "Sarees",

      nameBn: "শাড়ি",
    });

    const secondCategory =
      await Category.create({
        name: "Blouses",
        nameBn: "ব্লাউস"
      });

    const subcategory =
      await Subcategory.create({
        name: "Banarasi",

        category: category._id,
      });

    const productData = {
      seller: seller._id,

      category: category._id,

      subcategory: subcategory._id,

      name: "Test Banarasi Saree",

      description:
        "A traditional silk saree for testing the catalog.",

      fabric: "Silk",

      media: [
        {
          type: "image",

          url: "https://example.com/test.jpg",
        },
      ],
    };

    const product =
      await Product.create(productData);

    const variantData = {
      product: product._id,

      sku: "TEST-BAN-001",

      color: {
        name: "Red",

        hex: "#650F28",
      },

      mrp: 399900,

      sellingPrice: 249900,

      stock: 25,

      reservedStock: 5,

      isDefault: true,
    };

    const variant =
      await ProductVariant.create(
        variantData
      );

    await test(
      "English slug generation",

      async () => {
        assert.equal(
          createSlug("Banarasi Silk"),

          "banarasi-silk"
        );
      }
    );

    await test(
      "Bengali slug generation",

      async () => {
        assert.equal(
          createSlug("জামদানি শাড়ি"),

          "জামদানি-শাড়ি"
        );
      }
    );

    await test(
      "Category slug generated automatically",

      async () => {
        assert.equal(
          category.slug,

          "sarees"
        );
      }
    );

    await test(
      "Duplicate category rejected",

      async () => {
        await assert.rejects(
          Category.create({
            name: "Sarees",
          }),

          (error) =>
            error.code === 11000
        );
      }
    );

    await test(
      "Duplicate subcategory rejected",

      async () => {
        await assert.rejects(
          Subcategory.create({
            category: category._id,

            name: "Banarasi",
          }),

          (error) =>
            error.code === 11000
        );
      }
    );

    await test(
      "Same subcategory name allowed under another category",

      async () => {
        const result =
          await Subcategory.create({
            category: secondCategory._id,

            name: "Banarasi",
          });

        assert.ok(result._id);
      }
    );

    await test(
      "Missing parent category rejected",

      async () => {
        await assert.rejects(
          Subcategory.create({
            category:
              new mongoose.Types.ObjectId(),

            name: "Invalid Category",
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "New product defaults to draft",

      async () => {
        assert.equal(
          product.status,

          PRODUCT_STATUS.DRAFT
        );
      }
    );

    await test(
      "Buyer cannot be assigned as product seller",

      async () => {
        await assert.rejects(
          Product.create({
            ...productData,

            seller: buyer._id,
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "Incorrect category and subcategory relationship rejected",

      async () => {
        await assert.rejects(
          Product.create({
            ...productData,

            category: secondCategory._id,
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "Product slugs are unique",

      async () => {
        const anotherProduct =
          await Product.create(
            productData
          );

        assert.notEqual(
          anotherProduct.slug,

          product.slug
        );
      }
    );

    await test(
      "Selling price above MRP rejected",

      async () => {
        await assert.rejects(
          ProductVariant.create({
            ...variantData,

            sku: "INVALID-PRICE",

            isDefault: false,

            sellingPrice: 500000,
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "Fractional paise rejected",

      async () => {
        await assert.rejects(
          ProductVariant.create({
            ...variantData,

            sku: "INVALID-PAISE",

            isDefault: false,

            sellingPrice: 249900.5,
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "Negative stock rejected",

      async () => {
        await assert.rejects(
          ProductVariant.create({
            ...variantData,

            sku: "INVALID-STOCK",

            isDefault: false,

            stock: -1,
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "Reserved stock above total stock rejected",

      async () => {
        await assert.rejects(
          ProductVariant.create({
            ...variantData,

            sku: "INVALID-RESERVED",

            isDefault: false,

            stock: 5,

            reservedStock: 10,
          }),

          {
            name: "ValidationError",
          }
        );
      }
    );

    await test(
      "Duplicate SKU rejected",

      async () => {
        await assert.rejects(
          ProductVariant.create({
            ...variantData,

            isDefault: false,
          }),

          (error) =>
            error.code === 11000
        );
      }
    );

    await test(
      "Multiple default variants rejected",

      async () => {
        await assert.rejects(
          ProductVariant.create({
            ...variantData,

            sku: "SECOND-DEFAULT",
          }),

          (error) =>
            error.code === 11000
        );
      }
    );

    await test(
      "Available stock calculated correctly",

      async () => {
        assert.equal(
          variant.availableStock,

          20
        );
      }
    );

    await test(
      "Discount calculated correctly",

      async () => {
        assert.equal(
          variant.discountPercentage,

          38
        );
      }
    );

    await test(
      "Seller can access own product",

      async () => {
        const owned =
          await getOwnedProduct({
            productId: product._id,

            sellerId: seller._id,
          });

        assert.equal(
          String(owned._id),

          String(product._id)
        );
      }
    );

    await test(
      "Seller cannot access another seller product",

      async () => {
        await assert.rejects(
          getOwnedProduct({
            productId: product._id,

            sellerId: secondSeller._id,
          }),

          (error) =>
            error.statusCode === 404
        );
      }
    );

    await test(
      "Seller cannot access another seller variant",

      async () => {
        await assert.rejects(
          getOwnedVariant({
            variantId: variant._id,

            sellerId: secondSeller._id,
          }),

          (error) =>
            error.statusCode === 404
        );
      }
    );

    await test(
      "Product summary calculated correctly",

      async () => {
        const summary =
          await getProductSummary(
            product._id
          );

        assert.equal(
          summary.availableStock,

          20
        );

        assert.equal(
          summary.minPrice,

          249900
        );

        assert.equal(
          summary.variantCount,

          1
        );
      }
    );

    await test(
      "Draft product hidden from public catalog",

      async () => {
        assert.equal(
          await isProductPublic(product),

          false
        );
      }
    );

    await test(
      "Complete product eligible for submission",

      async () => {
        assert.equal(
          await validateProductForSubmission(
            product
          ),

          true
        );
      }
    );

    await test(
      "Approved product eligible for public catalog",

      async () => {
        product.status =
          PRODUCT_STATUS.APPROVED;

        product.publishedAt =
          new Date();

        await product.save();

        assert.equal(
          await isProductPublic(product),

          true
        );
      }
    );

    await test(
      "Inactive category rejected",

      async () => {
        category.isActive = false;

        await category.save();

        try {
          await assert.rejects(
            validateCategorySelection({
              categoryId: category._id,

              subcategoryId: subcategory._id,
            }),

            (error) =>
              error.code ===
              "INVALID_CATEGORY"
          );
        } finally {
          category.isActive = true;

          await category.save();
        }
      }
    );

    await test(
      "Inactive category hides approved product",

      async () => {
        category.isActive = false;

        await category.save();

        try {
          assert.equal(
            await isProductPublic(product),

            false
          );
        } finally {
          category.isActive = true;

          await category.save();
        }
      }
    );

    console.log(
      "========================================"
    );

    console.log(
      "MAITHILI CATALOG TEST REPORT"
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
  } catch (error) {
    console.error(
      "Catalog testing failed:",

      error
    );

    process.exitCode = 1;
  } finally {
    try {
      if (
        connected &&

        mongoose.connection.name ===
          databaseName &&

        databaseName.startsWith(
          "maithili_catalog_test_"
        )
      ) {
        await mongoose.connection
          .dropDatabase();

        console.log(
          "Temporary test database removed"
        );
      }
    } catch (error) {
      console.error(
        "Test database cleanup failed:",

        error.message
      );

      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  }
};

testCatalog();