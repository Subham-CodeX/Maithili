import {
  rateLimit,
} from "express-rate-limit";

const createLimiter = ({
  windowMs,
  limit,
  message,
  code,
}) => {
  return rateLimit({
    windowMs,

    limit,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
      success: false,

      message,

      code,
    },
  });
};


export const apiLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 300,

    message:
      "Too many requests. Please try again later.",

    code:
      "API_RATE_LIMIT",
  });


export const loginLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 10,

    message:
      "Too many login attempts. Please try again later.",

    code:
      "LOGIN_RATE_LIMIT",
  });


export const registrationLimiter =
  createLimiter({
    windowMs:
      60 * 60 * 1000,

    limit: 10,

    message:
      "Too many registration requests.",

    code:
      "REGISTRATION_RATE_LIMIT",
  });


export const otpRequestLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 5,

    message:
      "Too many verification code requests.",

    code:
      "OTP_REQUEST_RATE_LIMIT",
  });


export const otpVerifyLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 15,

    message:
      "Too many verification attempts.",

    code:
      "OTP_VERIFY_RATE_LIMIT",
  });


export const refreshLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 60,

    message:
      "Too many session refresh requests.",

    code:
      "REFRESH_RATE_LIMIT",
  });