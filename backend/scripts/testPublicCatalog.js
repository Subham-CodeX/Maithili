import "dotenv/config";

import assert from "node:assert/strict";

import {
  randomUUID,
} from "node:crypto";

import mongoose from "mongoose";
import request from "supertest";

import app from "../app.js";

import User from "../models/User.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";
import Product from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";

const databaseName =
  `mpc_${randomUUID().replaceAll("-", "")}`;

const BASE =
  "/api/v1/catalog";

let passed = 0;
let failed = 0;

let seller;
let category;
let subcategory;

let firstProduct;
let secondProduct;
let thirdProduct;

let hiddenProducts = [];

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

const api = (path) =>
  request(app).get(
    `${BASE}${path}`
  );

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

const getData = async (path) => {
  const response =
    await api(path);

  expectStatus(response, 200);

  assert.equal(
    response.body.success,
    true
  );

  return response.body.data;
};

const createSeller = async (
  extra = {}
) =>
  User.create({
    name: "Catalog Test Seller",

    email:
      `catalog-${randomUUID()}@example.com`,

    password: "Catalog@123456",

    role: "seller",

    accountStatus: "active",

    isEmailVerified: true,

    ...extra,
  });

const createVariant = async (
  product,
  extra = {}
) =>
  ProductVariant.create({
    product: product._id,

    color: {
      name: "Maroon",
      hex: "#650F28",
    },

    size: "Free Size",

    mrp: 300000,
    sellingPrice: 200000,

    stock: 10,
    reservedStock: 0,

    isActive: true,
    isDefault: true,

    ...extra,
  });

const createProduct = async ({
  productData = {},
  variantData = {},
  withVariant = true,
} = {}) => {
  const product =
    await Product.create({
      seller: seller._id,

      category: category._id,

      subcategory: subcategory._id,

      name: "Catalog Test Saree",

      description:
        "Traditional saree for public catalog testing.",

      fabric: "Silk",

      occasion: "Wedding",

      brand: "Maithili",

      status: "approved",

      isActive: true,

      publishedAt: new Date(
        Date.now() - 60000
      ),

      media: [
        {
          type: "image",

          url:
            "https://example.com/catalog.webp",

          publicId:
            "private-cloudinary-reference",

          isPrimary: true,

          displayOrder: 0,

          width: 1200,
          height: 1600,
        },
      ],

      ...productData,
    });

  if (withVariant) {
    await createVariant(
      product,
      variantData
    );
  }

  return product;
};

const ids = (products) =>
  products.map(
    (product) =>
      String(product._id)
  );

const containsProduct = (
  products,
  product
) =>
  ids(products).includes(
    String(product._id)
  );

const assertPrivateFieldsAbsent = (
  value
) => {
  if (
    value === null ||
    typeof value !== "object"
  ) {
    return;
  }

  const forbidden = [
    "password",
    "email",
    "publicId",
    "reviewedBy",
    "reviewedAt",
    "rejectionReason",
    "submittedAt",
    "reservedStock",
    "stock",
    "lowStockThreshold",
    "sku",
    "__v",
    "accountStatus",
    "isEmailVerified",
    "searchScore",
  ];

  for (
    const [key, child]
      of Object.entries(value)
  ) {
    assert.ok(
      !forbidden.includes(key),
      `Private field exposed: ${key}`
    );

    assertPrivateFieldsAbsent(
      child
    );
  }
};


const setup = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error(
      "MONGO_URI is required"
    );
  }

  await mongoose.connect(
    process.env.MONGO_URI,

    {
      dbName: databaseName,
      autoIndex: true,
    }
  );

  assert.equal(
    mongoose.connection.name,
    databaseName,
    "Unsafe test database connection"
  );

  console.log(
    `Public catalog database: ${databaseName}`
  );

  await Promise.all([
    User.init(),
    Category.init(),
    Subcategory.init(),
    Product.init(),
    ProductVariant.init(),
  ]);

  seller = await createSeller();

  category =
    await Category.create({
      name: "Catalog Sarees",
      nameBn: "শাড়ি",
      isActive: true,
    });

  subcategory =
    await Subcategory.create({
      category: category._id,
      name: "Catalog Silk",
      isActive: true,
    });

  firstProduct =
    await createProduct({
      productData: {
        name:
          "Premium Banarasi Silk Saree",

        nameBn: "বেনারসি শাড়ি",

        isFeatured: true,

        soldCount: 20,

        ratingAverage: 4.5,
        ratingCount: 10,

        publishedAt: new Date(
          Date.now() - 30000
        ),
      },

      variantData: {
        color: {
          name: "Red",
          hex: "#FF0000",
        },

        mrp: 200000,
        sellingPrice: 100000,

        stock: 10,
        reservedStock: 2,
      },
    });


  await createVariant(
    firstProduct,

    {
      color: {
        name: "Blue",
        hex: "#0000FF",
      },

      mrp: 300000,
      sellingPrice: 250000,

      stock: 5,

      isDefault: false,
    }
  );

  // Inactive variant must never appear.

  await createVariant(
    firstProduct,

    {
      color: {
        name: "Invisible",
      },

      mrp: 10000,
      sellingPrice: 5000,

      isActive: false,
      isDefault: false,
    }
  );

  secondProduct =
    await createProduct({
      productData: {
        name: "Daily Cotton Saree",

        fabric: "Cotton",
        occasion: "Daily Wear",

        soldCount: 50,

        ratingAverage: 4.8,
        ratingCount: 20,

        publishedAt: new Date(
          Date.now() - 20000
        ),
      },

      variantData: {
        color: {
          name: "Green",
        },

        mrp: 200000,
        sellingPrice: 150000,

        stock: 5,
        reservedStock: 5,
      },
    });

  thirdProduct =
    await createProduct({
      productData: {
        name: "Traditional Tussar Saree",

        fabric: "Tussar Silk",

        soldCount: 5,

        ratingAverage: 3.5,
        ratingCount: 2,

        publishedAt: new Date(
          Date.now() - 10000
        ),
      },

      variantData: {
        color: {
          name: "Maroon",
        },

        mrp: 500000,
        sellingPrice: 300000,

        stock: 12,
      },
    });

  // Hidden status fixtures.

  for (const status of [
    "draft",
    "pending",
    "rejected",
    "archived",
  ]) {
    hiddenProducts.push(
      await createProduct({
        productData: {
          name: `Hidden ${status}`,
          status,
        },
      })
    );
  }

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden inactive product",
        isActive: false,
      },
    })
  );

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden unpublished product",
        publishedAt: null,
      },
    })
  );

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden future product",

        publishedAt: new Date(
          Date.now() + 86400000
        ),
      },
    })
  );

  const suspendedSeller =
    await createSeller({
      accountStatus: "suspended",
    });

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden suspended seller",
        seller: suspendedSeller._id,
      },
    })
  );

  const unverifiedSeller =
    await createSeller({
      isEmailVerified: false,
    });

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden unverified seller",
        seller: unverifiedSeller._id,
      },
    })
  );

  const inactiveCategory =
    await Category.create({
      name: "Inactive Catalog Category",
      isActive: false,
    });

  const inactiveCategoryChild =
    await Subcategory.create({
      name: "Inactive Parent Child",
      category: inactiveCategory._id,
      isActive: true,
    });

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden inactive category",

        category:
          inactiveCategory._id,

        subcategory:
          inactiveCategoryChild._id,
      },
    })
  );

  const inactiveSubcategory =
    await Subcategory.create({
      name: "Inactive Catalog Subcategory",

      category: category._id,

      isActive: false,
    });

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden inactive subcategory",

        subcategory:
          inactiveSubcategory._id,
      },
    })
  );

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden no variants",
      },

      withVariant: false,
    })
  );

  hiddenProducts.push(
    await createProduct({
      productData: {
        name: "Hidden inactive variants",
      },

      variantData: {
        isActive: false,
        isDefault: false,
      },
    })
  );
};


const main = async () => {
  await setup();

  await test(
    "01 - Categories accessible without login",
    async () => {
      const data =
        await getData("/categories");

      assert.ok(
        Array.isArray(data)
      );

      assert.equal(data.length, 1);
    }
  );

  await test(
    "02 - Inactive subcategories excluded",
    async () => {
      const data =
        await getData("/categories");

      assert.equal(
        data[0].subcategories.length,
        1
      );

      assert.equal(
        data[0].subcategories[0].slug,
        subcategory.slug
      );
    }
  );

  await test(
    "03 - Category details accessible",
    async () => {
      const data =
        await getData(
          `/categories/${category.slug}`
        );

      assert.equal(
        data.slug,
        category.slug
      );
    }
  );

  await test(
    "04 - Unknown category returns 404",
    async () => {
      expectStatus(
        await api(
          "/categories/unknown-category"
        ),
        404
      );
    }
  );

  await test(
    "05 - Category private fields excluded",
    async () => {
      assertPrivateFieldsAbsent(
        await getData("/categories")
      );
    }
  );


  await test(
    "06 - Product listing requires no login",
    async () => {
      const data =
        await getData("/products");

      assert.equal(
        data.products.length,
        3
      );

      assert.equal(
        data.pagination.total,
        3
      );
    }
  );

  await test(
    "07 - All ineligible products hidden",
    async () => {
      const data =
        await getData("/products");

      for (
        const product of hiddenProducts
      ) {
        assert.equal(
          containsProduct(
            data.products,
            product
          ),
          false
        );
      }
    }
  );

  await test(
    "08 - Hidden product detail endpoints return 404",
    async () => {
      for (
        const product of hiddenProducts
      ) {
        expectStatus(
          await api(
            `/products/${product.slug}`
          ),
          404
        );
      }
    }
  );

  await test(
    "09 - Hidden product variants inaccessible",
    async () => {
      for (
        const product of hiddenProducts
      ) {
        expectStatus(
          await api(
            `/products/${product.slug}/variants`
          ),
          404
        );
      }
    }
  );

  await test(
    "10 - Hidden product related endpoint inaccessible",
    async () => {
      expectStatus(
        await api(
          `/products/${hiddenProducts[0].slug}/related`
        ),
        404
      );
    }
  );

  await test(
    "11 - Out-of-stock product remains visible",
    async () => {
      const data =
        await getData(
          `/products/${secondProduct.slug}`
        );

      assert.equal(
        data.summary.isInStock,
        false
      );
    }
  );

  await test(
    "12 - Products without SKU remain visible",
    async () => {
      const data =
        await getData(
          `/products/${firstProduct.slug}`
        );

      assert.equal(
        data.variants.length,
        2
      );
    }
  );


  await test(
    "13 - English product search",
    async () => {
      const data =
        await getData(
          "/products?search=Banarasi"
        );

      assert.deepEqual(
        ids(data.products),
        [String(firstProduct._id)]
      );
    }
  );

  await test(
    "14 - Bengali product search",
    async () => {
      const data =
        await getData(
          `/products?search=${encodeURIComponent("বেনারসি")}`
        );

      assert.ok(
        containsProduct(
          data.products,
          firstProduct
        )
      );
    }
  );

  await test(
    "15 - Category filtering",
    async () => {
      const data =
        await getData(
          `/products?category=${category.slug}`
        );

      assert.equal(
        data.pagination.total,
        3
      );
    }
  );

  await test(
    "16 - Subcategory filtering",
    async () => {
      const data =
        await getData(
          `/products?category=${category.slug}&subcategory=${subcategory.slug}`
        );

      assert.equal(
        data.pagination.total,
        3
      );
    }
  );

  await test(
    "17 - Fabric filter case insensitive",
    async () => {
      const data =
        await getData(
          "/products?fabric=silk"
        );

      assert.deepEqual(
        ids(data.products),
        [String(firstProduct._id)]
      );
    }
  );

  await test(
    "18 - Occasion filtering",
    async () => {
      const data =
        await getData(
          "/products?occasion=Daily%20Wear"
        );

      assert.deepEqual(
        ids(data.products),
        [String(secondProduct._id)]
      );
    }
  );

  await test(
    "19 - Brand filtering",
    async () => {
      const data =
        await getData(
          "/products?brand=maithili"
        );

      assert.equal(
        data.pagination.total,
        3
      );
    }
  );

  await test(
    "20 - Colour filtering",
    async () => {
      const data =
        await getData(
          "/products?color=blue"
        );

      assert.deepEqual(
        ids(data.products),
        [String(firstProduct._id)]
      );

      assert.equal(
        data.products[0].summary.minPrice,
        250000
      );
    }
  );

  await test(
    "21 - Size filtering",
    async () => {
      const data =
        await getData(
          "/products?size=Free%20Size"
        );

      assert.equal(
        data.pagination.total,
        3
      );
    }
  );

  await test(
    "22 - Price range converted to paise",
    async () => {
      const data =
        await getData(
          "/products?minPrice=900&maxPrice=1100"
        );

      assert.deepEqual(
        ids(data.products),
        [String(firstProduct._id)]
      );

      assert.equal(
        data.products[0].summary.minPrice,
        100000
      );
    }
  );

  await test(
    "23 - Colour and price match same variant",
    async () => {
      const data =
        await getData(
          "/products?color=blue&maxPrice=1500"
        );

      assert.equal(
        data.pagination.total,
        0
      );
    }
  );

  await test(
    "24 - In-stock filter uses available stock",
    async () => {
      const data =
        await getData(
          "/products?inStock=true"
        );

      assert.equal(
        data.pagination.total,
        2
      );

      assert.equal(
        containsProduct(
          data.products,
          secondProduct
        ),
        false
      );
    }
  );

  await test(
    "25 - Inactive variants cannot match filters",
    async () => {
      const data =
        await getData(
          "/products?color=Invisible"
        );

      assert.equal(
        data.pagination.total,
        0
      );
    }
  );

  await test(
    "26 - Unknown search returns empty results",
    async () => {
      const data =
        await getData(
          "/products?search=nonexistentxyz"
        );

      assert.deepEqual(
        data.products,
        []
      );

      assert.equal(
        data.pagination.totalPages,
        0
      );
    }
  );


  await test(
    "27 - Newest sorting",
    async () => {
      const data =
        await getData(
          "/products?sort=newest"
        );

      assert.equal(
        String(data.products[0]._id),
        String(thirdProduct._id)
      );
    }
  );

  await test(
    "28 - Price ascending sorting",
    async () => {
      const data =
        await getData(
          "/products?sort=price-asc"
        );

      assert.deepEqual(
        data.products.map(
          (item) => item.summary.minPrice
        ),

        [100000, 150000, 300000]
      );
    }
  );

  await test(
    "29 - Price descending sorting",
    async () => {
      const data =
        await getData(
          "/products?sort=price-desc"
        );

      assert.deepEqual(
        data.products.map(
          (item) => item.summary.minPrice
        ),

        [300000, 150000, 100000]
      );
    }
  );

  await test(
    "30 - Popularity sorting",
    async () => {
      const data =
        await getData(
          "/products?sort=popular"
        );

      assert.equal(
        String(data.products[0]._id),
        String(secondProduct._id)
      );
    }
  );

  await test(
    "31 - Rating sorting",
    async () => {
      const data =
        await getData(
          "/products?sort=rating"
        );

      assert.equal(
        data.products[0].ratingAverage,
        4.8
      );
    }
  );

  await test(
    "32 - Discount sorting",
    async () => {
      const data =
        await getData(
          "/products?sort=discount"
        );

      assert.equal(
        data.products[0].summary
          .maxDiscountPercentage,
        50
      );
    }
  );

  await test(
    "33 - Search relevance sorting",
    async () => {
      const data =
        await getData(
          "/products?search=Banarasi&sort=relevance"
        );

      assert.equal(
        String(data.products[0]._id),
        String(firstProduct._id)
      );
    }
  );

  await test(
    "34 - Pagination excludes hidden products",
    async () => {
      const first =
        await getData(
          "/products?page=1&limit=2"
        );

      const second =
        await getData(
          "/products?page=2&limit=2"
        );

      assert.equal(
        first.pagination.total,
        3
      );

      assert.equal(
        first.pagination.totalPages,
        2
      );

      assert.equal(
        first.products.length,
        2
      );

      assert.equal(
        second.products.length,
        1
      );

      assert.equal(
        first.pagination.hasNextPage,
        true
      );

      assert.equal(
        second.pagination.hasNextPage,
        false
      );

      const combined = [
        ...ids(first.products),
        ...ids(second.products),
      ];

      assert.equal(
        new Set(combined).size,
        3
      );
    }
  );

  await test(
    "35 - Page beyond results returns empty array",
    async () => {
      const data =
        await getData(
          "/products?page=10&limit=2"
        );

      assert.deepEqual(
        data.products,
        []
      );

      assert.equal(
        data.pagination.total,
        3
      );
    }
  );

  await test(
    "36 - Public product details",
    async () => {
      const data =
        await getData(
          `/products/${firstProduct.slug}`
        );

      assert.equal(
        data.name,
        firstProduct.name
      );

      assert.ok(data.description);

      assert.ok(
        Array.isArray(data.media)
      );
    }
  );

  await test(
    "37 - Active variants only",
    async () => {
      const data =
        await getData(
          `/products/${firstProduct.slug}/variants`
        );

      assert.equal(
        data.variants.length,
        2
      );

      assert.ok(
        data.variants.every(
          (item) =>
            item.color.name !== "Invisible"
        )
      );
    }
  );

  await test(
    "38 - Available inventory calculation",
    async () => {
      const data =
        await getData(
          `/products/${firstProduct.slug}/variants`
        );

      const red =
        data.variants.find(
          (item) =>
            item.color.name === "Red"
        );

      assert.equal(
        red.availableStock,
        8
      );

      assert.equal(
        red.isInStock,
        true
      );
    }
  );

  await test(
    "39 - Primary image and summary correct",
    async () => {
      const data =
        await getData(
          `/products/${firstProduct.slug}`
        );

      assert.equal(
        data.primaryImage.isPrimary,
        true
      );

      assert.equal(
        data.summary.variantCount,
        2
      );

      assert.equal(
        data.summary.minPrice,
        100000
      );

      assert.equal(
        data.summary.maxPrice,
        250000
      );
    }
  );


  await test(
    "40 - Featured products only",
    async () => {
      const data =
        await getData(
          "/products/featured"
        );

      assert.deepEqual(
        ids(data),
        [String(firstProduct._id)]
      );
    }
  );

  await test(
    "41 - Related products exclude current product",
    async () => {
      const data =
        await getData(
          `/products/${firstProduct.slug}/related`
        );

      assert.equal(data.length, 2);

      assert.equal(
        containsProduct(
          data,
          firstProduct
        ),
        false
      );
    }
  );

  await test(
    "42 - Filter options use eligible products",
    async () => {
      const data =
        await getData("/filters");

      assert.ok(
        data.fabrics.includes("Silk")
      );

      assert.ok(
        data.colors.includes("Blue")
      );

      assert.ok(
        !data.colors.includes("Invisible")
      );

      assert.equal(
        data.priceRange.min,
        100000
      );

      assert.equal(
        data.priceRange.max,
        300000
      );
    }
  );


  await test(
    "43 - Public responses exclude private fields",
    async () => {
      for (const path of [
        "/products",
        `/products/${firstProduct.slug}`,
        `/products/${firstProduct.slug}/variants`,
        "/products/featured",
        `/products/${firstProduct.slug}/related`,
      ]) {
        assertPrivateFieldsAbsent(
          await getData(path)
        );
      }
    }
  );

  await test(
    "44 - Invalid queries rejected",
    async () => {
      const queries = [
        "page=0",
        "page=-1",
        "page=1.5",
        "page=1001",
        "limit=101",
        "limit=0",
        "sort=invalid",
        "sort=relevance",
        "minPrice=-100",
        "minPrice=abc",
        "minPrice=2000&maxPrice=1000",
        "minPrice=1.999",
        "inStock=yes",
        "featured=1",
        "subcategory=silk",
        "unknown=value",
        "color=red&color=blue",
        "search%5B%24ne%5D=test",
      ];

      for (const query of queries) {
        expectStatus(
          await api(
            `/products?${query}`
          ),
          400
        );
      }
    }
  );

  await test(
    "45 - Regex input treated as literal text",
    async () => {
      const data =
        await getData(
          `/products?color=${encodeURIComponent(".*")}`
        );

      assert.equal(
        data.pagination.total,
        0
      );
    }
  );

  await test(
    "46 - Unknown product returns 404",
    async () => {
      expectStatus(
        await api(
          "/products/nonexistent-product"
        ),
        404
      );
    }
  );

  await test(
    "47 - Invalid featured and related limits rejected",
    async () => {
      expectStatus(
        await api(
          "/products/featured?limit=21"
        ),
        400
      );

      expectStatus(
        await api(
          `/products/${firstProduct.slug}/related?limit=0`
        ),
        400
      );
    }
  );

  await test(
    "48 - Seller suspension immediately hides product",
    async () => {
      await User.updateOne(
        { _id: seller._id },

        {
          $set: {
            accountStatus: "suspended",
          },
        }
      );

      try {
        expectStatus(
          await api(
            `/products/${firstProduct.slug}`
          ),
          404
        );

        const data =
          await getData("/products");

        assert.equal(
          data.pagination.total,
          0
        );
      } finally {
        await User.updateOne(
          { _id: seller._id },

          {
            $set: {
              accountStatus: "active",
            },
          }
        );
      }
    }
  );

  await test(
    "49 - Catalog responses are not cached",
    async () => {
      const response =
        await api("/products");

      expectStatus(response, 200);

      assert.equal(
        response.headers["cache-control"],
        "no-store"
      );
    }
  );
};

try {
  await main();
} catch (error) {
  failed++;

  console.error(
    "Public catalog test setup failed:",
    error.stack || error.message
  );
} finally {
  try {
    await test(
      "50 - Temporary catalog database removed safely",
      async () => {
        assert.equal(
          mongoose.connection.readyState,
          1
        );

        assert.equal(
          mongoose.connection.name,
          databaseName
        );

        assert.match(
          databaseName,
          /^mpc_[a-f0-9]{32}$/
        );

        await mongoose.connection
          .dropDatabase();

        console.log(
          "Temporary catalog database removed"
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
    "MAITHILI PUBLIC CATALOG TEST REPORT"
  );

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total: ${passed + failed}`);

  console.log(
    "========================================"
  );

  if (
    failed > 0 ||
    passed !== 50
  ) {
    process.exitCode = 1;
  }
}
