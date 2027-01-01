const readPositiveNumber = (
  name,
  fallback
) => {
  const value = Number(
    process.env[name] ?? fallback
  );

  if (
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new Error(
      `${name} must be a positive integer`
    );
  }

  return value;
};

export const ROLES = Object.freeze({
  ADMIN: "admin",
  SELLER: "seller",
  BUYER: "buyer",
});

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: "active",
  SUSPENDED: "suspended",
  BLOCKED: "blocked",
});

export const OTP_PURPOSES = Object.freeze({
  EMAIL_VERIFICATION: "email_verification",
  PASSWORD_RESET: "password_reset",
});

export const authConfig = Object.freeze({
  accessTokenSecret:
    process.env.JWT_SECRET,

  accessTokenExpiresIn:
    process.env.ACCESS_TOKEN_EXPIRES_IN ||
    "15m",

  accessTokenCookieMs:
    readPositiveNumber(
      "ACCESS_TOKEN_COOKIE_MS",
      15 * 60 * 1000
    ),

  refreshTokenCookieMs:
    readPositiveNumber(
      "REFRESH_TOKEN_COOKIE_MS",
      7 * 24 * 60 * 60 * 1000
    ),

  otpSecret:
    process.env.OTP_SECRET,

  otpExpiresMinutes:
    readPositiveNumber(
      "OTP_EXPIRES_MINUTES",
      10
    ),

  otpMaxAttempts:
    readPositiveNumber(
      "OTP_MAX_ATTEMPTS",
      5
    ),

  otpResendSeconds:
    readPositiveNumber(
      "OTP_RESEND_SECONDS",
      60
    ),

  cookieSecure:
    process.env.NODE_ENV === "production" ||
    process.env.COOKIE_SECURE === "true",

  cookieSameSite:
    process.env.COOKIE_SAME_SITE ||
    "lax",

  issuer: "maithili-api",

  audience: "maithili-web",
});

export const validateAuthConfig = () => {
  if (
    !authConfig.accessTokenSecret ||
    authConfig.accessTokenSecret.length < 32
  ) {
    throw new Error(
      "JWT_SECRET must contain at least 32 characters"
    );
  }

  if (
    !authConfig.otpSecret ||
    authConfig.otpSecret.length < 32
  ) {
    throw new Error(
      "OTP_SECRET must contain at least 32 characters"
    );
  }

  if (
    authConfig.accessTokenSecret ===
    authConfig.otpSecret
  ) {
    throw new Error(
      "JWT_SECRET and OTP_SECRET must be different"
    );
  }

  if (
    !["strict", "lax", "none"].includes(
      authConfig.cookieSameSite
    )
  ) {
    throw new Error(
      "Invalid COOKIE_SAME_SITE configuration"
    );
  }

  if (
    authConfig.cookieSameSite === "none" &&
    !authConfig.cookieSecure
  ) {
    throw new Error(
      "SameSite=None requires secure cookies"
    );
  }
};