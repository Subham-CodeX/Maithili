import "dotenv/config";

import assert from "node:assert/strict";
import sharp from "sharp";

import {
  configureCloudinary,
  verifyCloudinaryConnection,
} from "../config/cloudinary.js";

import {
  MEDIA_PURPOSE,
  getMediaRootFolder,
} from "../config/mediaConfig.js";

import {
  uploadCloudImage,
  deleteCloudImage,
} from "../services/cloudinaryService.js";

let uploadedPublicId = null;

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

    return true;
  } catch (error) {
    failed++;

    console.error(
      `FAIL - ${name}`
    );

    console.error(
      `       ${error.message}`
    );

    return false;
  }
};

const runTests = async () => {
  try {
    const configured = await test(
      "Cloudinary configuration loaded",

      async () => {
        configureCloudinary();
      }
    );

    if (!configured) return;

    const connected = await test(
      "Cloudinary connection verified",

      async () => {
        assert.equal(
          await verifyCloudinaryConnection(),

          true
        );
      }
    );

    if (!connected) return;

    let uploadedImage;

    const uploaded = await test(
      "Test image uploaded successfully",

      async () => {
        const buffer = await sharp({
          create: {
            width: 800,

            height: 600,

            channels: 3,

            background: {
              r: 101,
              g: 15,
              b: 40,
            },
          },
        })
          .jpeg()
          .toBuffer();

        uploadedImage =
          await uploadCloudImage(
            {
              buffer,

              mimetype:
                "image/jpeg",

              originalname:
                "maithili-test.jpg",
            },

            {
              purpose:
                MEDIA_PURPOSE.TEST,
            }
          );

        uploadedPublicId =
          uploadedImage.publicId;

        assert.ok(
          uploadedPublicId
        );

        console.log(
          "       Public ID:",
          uploadedPublicId
        );

        console.log(
          "       Image URL:",
          uploadedImage.url
        );
      }
    );

    if (!uploaded) return;

    await test(
      "Secure HTTPS image URL returned",

      async () => {
        assert.ok(
          uploadedImage.url.startsWith(
            "https://"
          )
        );
      }
    );

    await test(
      "Cloud image format is WebP",

      async () => {
        assert.equal(
          uploadedImage.format,

          "webp"
        );
      }
    );

    await test(
      "Cloud image dimensions are correct",

      async () => {
        assert.equal(
          uploadedImage.width,
          800
        );

        assert.equal(
          uploadedImage.height,
          600
        );
      }
    );

    await test(
      "Image stored in test namespace",

      async () => {
        assert.ok(
          uploadedPublicId.startsWith(
            `${getMediaRootFolder()}/tests/`
          )
        );
      }
    );

    const deletedPublicId =
      uploadedPublicId;

    const deleted = await test(
      "Cloud image deleted successfully",

      async () => {
        const result =
          await deleteCloudImage(
            uploadedPublicId
          );

        assert.equal(
          result.success,
          true
        );

        uploadedPublicId = null;
      }
    );

    if (deleted) {
      await test(
        "Repeated deletion handled safely",

        async () => {
          const result =
            await deleteCloudImage(
              deletedPublicId
            );

          assert.equal(
            result.success,
            true
          );
        }
      );
    }
  } finally {
    if (uploadedPublicId) {
      try {
        await deleteCloudImage(
          uploadedPublicId
        );

        console.log(
          "Temporary cloud image removed"
        );
      } catch {
        failed++;

        console.error(
          "Manual cleanup required:",
          uploadedPublicId
        );
      }
    }

    console.log(
      "========================================"
    );

    console.log(
      "MAITHILI CLOUDINARY TEST REPORT"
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
};

runTests().catch((error) => {
  console.error(
    "Cloudinary testing failed:",
    error.message
  );

  process.exitCode = 1;
});
