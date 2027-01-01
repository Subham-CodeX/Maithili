import {
  authConfig,
} from "../config/authConfig.js";

export const COOKIE_NAMES =
  Object.freeze({
    ACCESS: "maithili_access",

    REFRESH: "maithili_refresh",
  });

const baseCookieOptions = {
  httpOnly: true,

  secure:
    authConfig.cookieSecure,

  sameSite:
    authConfig.cookieSameSite,

  path: "/",
};

export const setAuthCookies = (
  res,
  {
    accessToken,
    refreshToken,
    expiresAt,
  }
) => {
  res.cookie(
    COOKIE_NAMES.ACCESS,

    accessToken,

    {
      ...baseCookieOptions,

      maxAge:
        authConfig.accessTokenCookieMs,
    }
  );

  const refreshMaxAge =
    expiresAt
      ? Math.max(
          0,
          new Date(expiresAt).getTime() -
            Date.now()
        )
      : authConfig.refreshTokenCookieMs;

  res.cookie(
    COOKIE_NAMES.REFRESH,

    refreshToken,

    {
      ...baseCookieOptions,

      maxAge: refreshMaxAge,
    }
  );
};

export const clearAuthCookies = (
  res
) => {
  res.clearCookie(
    COOKIE_NAMES.ACCESS,

    baseCookieOptions
  );

  res.clearCookie(
    COOKIE_NAMES.REFRESH,

    baseCookieOptions
  );
};