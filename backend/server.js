import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";

import {
  validateAuthConfig,
} from "./config/authConfig.js";

import {
  isCloudinaryConfigured,
  configureCloudinary,
} from "./config/cloudinary.js";

import User from "./models/User.js";
import Session from "./models/Session.js";
import EmailOTP from "./models/EmailOTP.js";

import Category from "./models/Category.js";
import Subcategory from "./models/Subcategory.js";
import Product from "./models/Product.js";
import ProductVariant from "./models/ProductVariant.js";

import MediaCleanupJob from "./models/MediaCleanupJob.js";
import MediaUploadIntent from "./models/MediaUploadIntent.js";

import {
  startMediaCleanupWorker,
  stopMediaCleanupWorker,
} from "./services/mediaCleanupService.js";

import ProductModerationLog from "./models/ProductModerationLog.js";

const PORT =
  process.env.PORT ||
  5000;

let server;

let shuttingDown = false;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing"
      );
    }

    validateAuthConfig();

    console.log(
      "Authentication configuration validated"
    );


    if (isCloudinaryConfigured()) {
      configureCloudinary();

      console.log(
        "Cloudinary media configuration loaded"
      );
    } else {
      console.warn(
        "Warning: Cloudinary media storage is not configured"
      );
    }

    await connectDB();

    await Promise.all([
      User.init(),

      Session.init(),

      EmailOTP.init(),
    ]);

    await Promise.all([
      Category.init(),

      Subcategory.init(),

      Product.init(),

      ProductVariant.init(),

      MediaCleanupJob.init(),

      MediaUploadIntent.init(),

      ProductModerationLog.init(),
    ]);

    console.log(
      "Catalog database models initialized"
    );

    console.log(
      "Catalog database indexes ready"
    );

    if (isCloudinaryConfigured()) {
      startMediaCleanupWorker();
    }

    console.log(
      "Authentication models initialized"
    );

    console.log(
      "Authentication database indexes ready"
    );


    if (
      !process.env.BREVO_API_KEY ||
      !process.env.EMAIL_FROM_ADDRESS
    ) {
      console.warn(
        "Warning: Brevo email service is not configured"
      );
    } else {
      console.log(
        "Brevo email configuration loaded"
      );
    }


    server = app.listen(
      PORT,

      () => {
        console.log(
          "========================================"
        );

        console.log(
          "MAITHILI - মৈথিলী"
        );

        console.log(
          `Server: http://localhost:${PORT}`
        );

        console.log(
          `Environment: ${process.env.NODE_ENV}`
        );

        console.log(
          "Authentication foundation ready"
        );

        console.log(
          "Catalog foundation ready"
        );

        console.log(
          "Media foundation initialized"
        );

        console.log(
          "========================================"
        );
      }
    );

    server.on(
      "error",

      (error) => {
        console.error(
          "Server error:",

          error.message
        );

        process.exit(1);
      }
    );
  } catch (error) {
    console.error(
      "Server startup failed:",

      error.message
    );

    await mongoose
      .disconnect()
      .catch(() => {});

    process.exit(1);
  }
};


const shutdown = async (
  signal
) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(
    `${signal} received. Shutting down.`
  );

  const closeDatabase =
    async () => {
      await stopMediaCleanupWorker();
      await mongoose.disconnect();

      process.exit(0);
    };

  setTimeout(
    () => process.exit(1),

    10000
  ).unref();

  if (server) {
    server.close(() => {
      closeDatabase().catch(
        () => process.exit(1)
      );
    });
  } else {
    await closeDatabase();
  }
};

process.on(
  "SIGINT",

  () => shutdown("SIGINT")
);

process.on(
  "SIGTERM",

  () => shutdown("SIGTERM")
);

startServer();