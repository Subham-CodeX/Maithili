import express from "express";

import {
  register,
  verifyEmail,
  resendOTP,
  login,
  refresh,
  getMe,
  logout,
  logoutAll,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
  getSessions,
  deleteSession,
} from "../controllers/authController.js";

import {
  protect,
} from "../middleware/authMiddleware.js";

import {
  loginLimiter,
  registrationLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  refreshLimiter,
} from "../middleware/rateLimitMiddleware.js";

import {
  validateRequest,
} from "../middleware/validateMiddleware.js";

import {
  registerValidator,
  verifyEmailValidator,
  resendOTPValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
  updateProfileValidator,
  revokeSessionValidator,
} from "../validators/authValidators.js";

const router = express.Router();


router.use((req, res, next) => {
  res.set(
    "Cache-Control",
    "no-store"
  );

  next();
});


router.post(
  "/register",

  registrationLimiter,

  registerValidator,

  validateRequest,

  register
);


router.post(
  "/verify-email",

  otpVerifyLimiter,

  verifyEmailValidator,

  validateRequest,

  verifyEmail
);


router.post(
  "/resend-otp",

  otpRequestLimiter,

  resendOTPValidator,

  validateRequest,

  resendOTP
);


router.post(
  "/login",

  loginLimiter,

  loginValidator,

  validateRequest,

  login
);


router.post(
  "/refresh",

  refreshLimiter,

  refresh
);

router.post(
  "/logout",

  logout
);


router.post(
  "/forgot-password",

  otpRequestLimiter,

  forgotPasswordValidator,

  validateRequest,

  forgotPassword
);


router.post(
  "/reset-password",

  otpVerifyLimiter,

  resetPasswordValidator,

  validateRequest,

  resetPassword
);


router.get(
  "/me",

  protect,

  getMe
);


router.post(
  "/logout-all",

  protect,

  logoutAll
);


router.patch(
  "/change-password",

  protect,

  loginLimiter,

  changePasswordValidator,

  validateRequest,

  changePassword
);


router.patch(
  "/profile",

  protect,

  updateProfileValidator,

  validateRequest,

  updateProfile
);


router.get(
  "/sessions",

  protect,

  getSessions
);


router.delete(
  "/sessions/:id",

  protect,

  revokeSessionValidator,

  validateRequest,

  deleteSession
);

export default router;