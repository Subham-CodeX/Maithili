import "dotenv/config";

import assert from "node:assert/strict";

import {
  randomUUID,
} from "node:crypto";

import mongoose from "mongoose";

import {
  getMediaRootFolder,
} from "../config/mediaConfig.js";

import {
  validateSubmissionMedia,
} from "../validators/submissionMediaValidator.js";

const objectId = () =>
  new mongoose.Types.ObjectId().toString();

const sellerId = objectId();
const productId = objectId();
const variantId = objectId();

const cloudName =
  process.env.CLOUDINARY_CLOUD_NAME ||
  "maithili-test";

process.env.CLOUDINARY_CLOUD_NAME =
  cloudName;

const prefix =
  `${getMediaRootFolder()}/sellers/` +
  `${sellerId}/products/${productId}/`;

const createImage = (
  folder,
  order = 0,
  primary = false
) => {
  const publicId =
    `${prefix}${folder}/${randomUUID()}`;

  return {
    _id: objectId(),

    type: "image",

    publicId,

    url:
      `https://res.cloudinary.com/` +
      `${cloudName}/image/upload/` +
      `v1234567890/${publicId}.webp`,

    format: "webp",

    width: 1200,

    height: 1600,

    bytes: 150000,

    displayOrder: order,

    isPrimary: primary,
  };
};

const createProduct = () => ({
  _id: productId,

  seller: sellerId,

  media: [
    createImage("gallery", 0, true),
    createImage("gallery", 1, false),
  ],
});

const createVariant = () => ({
  _id: variantId,

  image: createImage(
    `variants/${variantId}`
  ),
});

let passed = 0;
let failed = 0;

const test = (name, callback) => {
  try {
    callback();

    passed++;

    console.log(`PASS - ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL - ${name}`);

    console.error(error.message);
  }
};

const rejects = (change) => {
  const product = createProduct();

  change(product);

  assert.throws(
    () =>
      validateSubmissionMedia(product),

    (error) =>
      error.statusCode === 400
  );
};

test("Valid gallery accepted", () => {
  assert.equal(
    validateSubmissionMedia(
      createProduct()
    ),
    true
  );
});

test("Empty gallery rejected", () => {
  rejects((product) => {
    product.media = [];
  });
});

test("Missing primary rejected", () => {
  rejects((product) => {
    product.media[0].isPrimary = false;
  });
});

test("Multiple primary images rejected", () => {
  rejects((product) => {
    product.media[1].isPrimary = true;
  });
});

test("Primary must be first", () => {
  rejects((product) => {
    product.media[0].isPrimary = false;
    product.media[1].isPrimary = true;
  });
});

test("Duplicate display order rejected", () => {
  rejects((product) => {
    product.media[1].displayOrder = 0;
  });
});

test("Nonconsecutive order rejected", () => {
  rejects((product) => {
    product.media[1].displayOrder = 5;
  });
});

test("Duplicate media ID rejected", () => {
  rejects((product) => {
    product.media[1]._id =
      product.media[0]._id;
  });
});

test("Duplicate cloud reference rejected", () => {
  rejects((product) => {
    product.media[1].publicId =
      product.media[0].publicId;

    product.media[1].url =
      product.media[0].url;
  });
});

test("Nine images rejected", () => {
  rejects((product) => {
    product.media = Array.from(
      { length: 9 },

      (_, index) =>
        createImage(
          "gallery",
          index,
          index === 0
        )
    );
  });
});

test("External URL rejected", () => {
  rejects((product) => {
    product.media[0].url =
      "https://example.com/image.webp";
  });
});

test("HTTP URL rejected", () => {
  rejects((product) => {
    product.media[0].url =
      product.media[0].url.replace(
        "https:",
        "http:"
      );
  });
});

test("Different cloud account rejected", () => {
  rejects((product) => {
    product.media[0].url =
      product.media[0].url.replace(
        `/${cloudName}/`,
        `/${cloudName}-other/`
      );
  });
});

test("Mismatched public ID rejected", () => {
  rejects((product) => {
    product.media[0].publicId =
      `${prefix}gallery/${randomUUID()}`;
  });
});

test("Foreign seller image rejected", () => {
  rejects((product) => {
    product.media[0].publicId =
      product.media[0].publicId.replace(
        sellerId,
        objectId()
      );
  });
});

test("Non-WebP image rejected", () => {
  rejects((product) => {
    product.media[0].format = "jpeg";
  });
});

test("Zero width rejected", () => {
  rejects((product) => {
    product.media[0].width = 0;
  });
});

test("Excessive dimensions rejected", () => {
  rejects((product) => {
    product.media[0].height = 1601;
  });
});

test("Fractional dimensions rejected", () => {
  rejects((product) => {
    product.media[0].width = 500.5;
  });
});

test("Invalid bytes rejected", () => {
  rejects((product) => {
    product.media[0].bytes = 0;
  });
});

test("Valid variant image accepted", () => {
  assert.equal(
    validateSubmissionMedia(
      createProduct(),
      [createVariant()]
    ),
    true
  );
});

test("Variant image is optional", () => {
  assert.equal(
    validateSubmissionMedia(
      createProduct(),

      [
        {
          _id: variantId,
          image: {},
        },
      ]
    ),
    true
  );
});

test("Wrong variant ownership rejected", () => {
  const variant = createVariant();

  variant._id = objectId();

  assert.throws(
    () =>
      validateSubmissionMedia(
        createProduct(),
        [variant]
      )
  );
});

test("Incomplete variant image rejected", () => {
  const variant = createVariant();

  variant.image.url = "";

  assert.throws(
    () =>
      validateSubmissionMedia(
        createProduct(),
        [variant]
      )
  );
});

test("Video cannot be primary", () => {
  rejects((product) => {
    product.media.push({
      _id: objectId(),

      type: "video",

      displayOrder: 2,

      isPrimary: true,
    });
  });
});

console.log(
  "\n========================================"
);

console.log(
  "MAITHILI SUBMISSION MEDIA TEST REPORT"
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
