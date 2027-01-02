import { rateLimit } from "express-rate-limit";

export const mediaUploadLimiter =
  rateLimit({
    windowMs: 15 * 60 * 1000,

    limit: 30,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    keyGenerator: (req) =>
      String(req.user._id),

    handler: (req, res) => {
      res.status(429).json({
        success: false,

        message:
          "Too many media upload requests. Please try again later.",

        code: "MEDIA_RATE_LIMIT",
      });
    },
  });