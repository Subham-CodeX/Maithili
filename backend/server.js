import "dotenv/config";

import mongoose from "mongoose";

import app from "./app.js";

import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

let server;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing from environment variables"
      );
    }

    await connectDB();

    server = app.listen(PORT, () => {
      console.log(
        "========================================"
      );

      console.log("MAITHILI - মৈথিলী");

      console.log(
        `Server: http://localhost:${PORT}`
      );

      console.log(
        `Environment: ${process.env.NODE_ENV}`
      );

      console.log(
        "========================================"
      );
    });

    server.on("error", (error) => {
      console.error("Server error:", error.message);

      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down.`);

  const closeDatabase = async () => {
    await mongoose.disconnect();

    process.exit(0);
  };

  if (server) {
    server.close(() => {
      closeDatabase().catch(() => process.exit(1));
    });
  } else {
    await closeDatabase();
  }

  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));

process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();