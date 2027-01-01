import "dotenv/config";

import assert from "node:assert/strict";
import sharp from "sharp";

import {
  MEDIA_LIMITS,
  MEDIA_PURPOSE,
  getMediaRootFolder,
} from "../config/mediaConfig.js";

import {
  processImage,
  validateImageFile,
  processMultipleImages,
} from "../services/imageProcessingService.js";

import {
  createMediaPublicId,
  deleteCloudImage,
} from "../services/cloudinaryService.js";

let passed = 0;
let failed = 0;

const test = async (name, callback) => {
  try {
    await callback();

    passed++;

    console.log(`PASS - ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL - ${name}`);

    console.error(
      `       ${error.message}`
    );
  }
};

const createTestImage = async ({
  width = 800,
  height = 600,
  format = "jpeg",
} = {}) => {
  const buffer = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: {
        r: 101,
        g: 15,
        b: 40,
      },
    },
  })
    .toFormat(format)
    .toBuffer();

  return {
    buffer,

    mimetype: `image/${format}`,

    originalname:
      `test-image.${format}`,

    size: buffer.length,
  };
};

const hasCode = (code) => {
  return (error) =>
    error.code === code;
};

const sellerId =
  "507f1f77bcf86cd799439011";

const productId =
  "507f1f77bcf86cd799439012";

const variantId =
  "507f1f77bcf86cd799439013";

const runTests = async () => {
  await test(
    "JPEG image accepted",
    async () => {
      const file =
        await createTestImage();

      const metadata =
        await validateImageFile(file);

      assert.equal(
        metadata.format,
        "jpeg"
      );
    }
  );

  await test(
    "PNG image accepted",
    async () => {
      const file =
        await createTestImage({
          format: "png",
        });

      const metadata =
        await validateImageFile(file);

      assert.equal(
        metadata.format,
        "png"
      );
    }
  );

  await test(
    "WebP image accepted",
    async () => {
      const file =
        await createTestImage({
          format: "webp",
        });

      const metadata =
        await validateImageFile(file);

      assert.equal(
        metadata.format,
        "webp"
      );
    }
  );

  await test(
    "Unsupported MIME type rejected",
    async () => {
      const file =
        await createTestImage();

      file.mimetype =
        "application/pdf";

      await assert.rejects(
        validateImageFile(file),

        hasCode(
          "UNSUPPORTED_IMAGE_TYPE"
        )
      );
    }
  );

  await test(
    "Empty image rejected",
    async () => {
      await assert.rejects(
        validateImageFile({
          buffer: Buffer.alloc(0),

          mimetype: "image/jpeg",
        }),

        hasCode("IMAGE_REQUIRED")
      );
    }
  );

  await test(
    "Oversized image rejected",
    async () => {
      await assert.rejects(
        validateImageFile({
          buffer: Buffer.alloc(
            MEDIA_LIMITS.MAX_FILE_SIZE + 1
          ),

          mimetype: "image/jpeg",
        }),

        hasCode("IMAGE_TOO_LARGE")
      );
    }
  );

  await test(
    "Fake JPEG content rejected",
    async () => {
      await assert.rejects(
        validateImageFile({
          buffer: Buffer.from(
            "This is not an image"
          ),

          mimetype: "image/jpeg",
        }),

        hasCode(
          "INVALID_IMAGE_CONTENT"
        )
      );
    }
  );

  await test(
    "MIME and image content mismatch rejected",
    async () => {
      const file =
        await createTestImage({
          format: "png",
        });

      file.mimetype =
        "image/jpeg";

      await assert.rejects(
        validateImageFile(file),

        hasCode(
          "IMAGE_TYPE_MISMATCH"
        )
      );
    }
  );

  await test(
    "SVG disguised as PNG rejected",
    async () => {
      const file = {
        buffer: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg"
             width="200" height="200">
             <rect width="200" height="200"/>
           </svg>`
        ),

        mimetype: "image/png",
      };

      await assert.rejects(
        validateImageFile(file),

        hasCode(
          "UNSUPPORTED_IMAGE_FORMAT"
        )
      );
    }
  );

  await test(
    "Small image dimensions rejected",
    async () => {
      const file =
        await createTestImage({
          width: 50,
          height: 50,
        });

      await assert.rejects(
        validateImageFile(file),

        hasCode(
          "IMAGE_DIMENSIONS_TOO_SMALL"
        )
      );
    }
  );

  await test(
    "Excessive image width rejected",
    async () => {
      const file =
        await createTestImage({
          width: 6001,
          height: 200,
        });

      await assert.rejects(
        validateImageFile(file),

        hasCode(
          "IMAGE_DIMENSIONS_TOO_LARGE"
        )
      );
    }
  );

  await test(
    "JPEG converted to WebP",
    async () => {
      const file =
        await createTestImage();

      const result =
        await processImage(file);

      const metadata =
        await sharp(
          result.buffer
        ).metadata();

      assert.equal(
        metadata.format,
        "webp"
      );
    }
  );

  await test(
    "Large image resized correctly",
    async () => {
      const file =
        await createTestImage({
          width: 3200,
          height: 2400,
        });

      const result =
        await processImage(file);

      assert.equal(
        result.width,
        1600
      );

      assert.equal(
        result.height,
        1200
      );
    }
  );

  await test(
    "Small image is not enlarged",
    async () => {
      const file =
        await createTestImage({
          width: 400,
          height: 300,
        });

      const result =
        await processImage(file);

      assert.equal(
        result.width,
        400
      );

      assert.equal(
        result.height,
        300
      );
    }
  );

  await test(
    "Image aspect ratio preserved",
    async () => {
      const file =
        await createTestImage({
          width: 2400,
          height: 4800,
        });

      const result =
        await processImage(file);

      assert.equal(
        result.width,
        800
      );

      assert.equal(
        result.height,
        1600
      );
    }
  );

  await test(
    "Processed image metadata returned",
    async () => {
      const file =
        await createTestImage();

      const result =
        await processImage(file);

      assert.equal(
        result.mimeType,
        "image/webp"
      );

      assert.equal(
        result.bytes,
        result.buffer.length
      );

      assert.equal(
        result.originalBytes,
        file.buffer.length
      );
    }
  );

  await test(
    "Multiple images processed",
    async () => {
      const first =
        await createTestImage();

      const second =
        await createTestImage({
          format: "png",
        });

      const results =
        await processMultipleImages([
          first,
          second,
        ]);

      assert.equal(
        results.length,
        2
      );
    }
  );

  await test(
    "Empty image batch rejected",
    async () => {
      await assert.rejects(
        processMultipleImages([]),

        hasCode("IMAGE_REQUIRED")
      );
    }
  );

  await test(
    "Maximum image count enforced",
    async () => {
      const file =
        await createTestImage();

      const files = Array.from(
        {
          length:
            MEDIA_LIMITS.MAX_PRODUCT_IMAGES + 1,
        },

        () => file
      );

      await assert.rejects(
        processMultipleImages(files),

        hasCode("TOO_MANY_IMAGES")
      );
    }
  );

  await test(
    "Product media public ID generated",
    async () => {
      const publicId =
        createMediaPublicId({
          purpose:
            MEDIA_PURPOSE.PRODUCT,

          sellerId,
          productId,
        });

      assert.ok(
        publicId.startsWith(
          `${getMediaRootFolder()}/sellers/${sellerId}/products/${productId}/gallery/`
        )
      );
    }
  );

  await test(
    "Variant media public ID generated",
    async () => {
      const publicId =
        createMediaPublicId({
          purpose:
            MEDIA_PURPOSE.VARIANT,

          sellerId,
          productId,
          variantId,
        });

      assert.ok(
        publicId.includes(
          `/variants/${variantId}/`
        )
      );
    }
  );

  await test(
    "Media public IDs are unique",
    async () => {
      const options = {
        purpose:
          MEDIA_PURPOSE.PRODUCT,

        sellerId,
        productId,
      };

      assert.notEqual(
        createMediaPublicId(options),

        createMediaPublicId(options)
      );
    }
  );

  await test(
    "Invalid product identifier rejected",
    async () => {
      assert.throws(
        () =>
          createMediaPublicId({
            purpose:
              MEDIA_PURPOSE.PRODUCT,

            sellerId,

            productId:
              "../invalid",
          }),

        hasCode(
          "INVALID_MEDIA_RESOURCE_ID"
        )
      );
    }
  );

  await test(
    "External public ID deletion rejected",
    async () => {
      await assert.rejects(
        deleteCloudImage(
          "external-folder/image"
        ),

        hasCode(
          "INVALID_MEDIA_PUBLIC_ID"
        )
      );
    }
  );

  await test(
    "Test media public ID generated",
    async () => {
      const publicId =
        createMediaPublicId({
          purpose:
            MEDIA_PURPOSE.TEST,
        });

      assert.ok(
        publicId.startsWith(
          `${getMediaRootFolder()}/tests/`
        )
      );
    }
  );

  console.log(
    "========================================"
  );

  console.log(
    "MAITHILI MEDIA FOUNDATION TEST REPORT"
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
};

runTests().catch((error) => {
  console.error(
    "Media testing failed:",
    error.message
  );

  process.exitCode = 1;
});
