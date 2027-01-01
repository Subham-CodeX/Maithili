import express from "express";
import mongoose from "mongoose";

const router = express.Router();

router.get("/", (req, res) => {
  const databaseConnected =
    mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,

    application: "Maithili API",

    status: databaseConnected
      ? "healthy"
      : "unavailable",

    database: databaseConnected
      ? "connected"
      : "disconnected",

    environment: process.env.NODE_ENV,

    timestamp: new Date().toISOString(),

    uptime: process.uptime(),
  });
});

export default router;