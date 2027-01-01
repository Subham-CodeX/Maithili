import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import {
  authConfig,
} from "../config/authConfig.js";


export const generateAccessToken = ({
  userId,
  sessionId,
}) => {
  return jwt.sign(
    {
      sid: String(sessionId),

      type: "access",
    },

    authConfig.accessTokenSecret,

    {
      algorithm: "HS256",

      subject: String(userId),

      expiresIn:
        authConfig.accessTokenExpiresIn,

      issuer:
        authConfig.issuer,

      audience:
        authConfig.audience,

      jwtid:
        crypto.randomUUID(),
    }
  );
};


export const verifyAccessToken = (
  token
) => {
  return jwt.verify(
    token,

    authConfig.accessTokenSecret,

    {
      algorithms: ["HS256"],

      issuer:
        authConfig.issuer,

      audience:
        authConfig.audience,
    }
  );
};

export const generateRefreshToken =
  () => {
    return crypto
      .randomBytes(64)
      .toString("hex");
  };


export const hashRefreshToken = (
  token
) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

export const generateOTP = () => {
  return crypto
    .randomInt(100000, 1000000)
    .toString();
};

export const hashOTP = ({
  otp,
  userId,
  email,
  purpose,
}) => {
  const payload = JSON.stringify([
    String(userId),

    email.toLowerCase().trim(),

    purpose,

    String(otp),
  ]);

  return crypto
    .createHmac(
      "sha256",
      authConfig.otpSecret
    )
    .update(payload)
    .digest("hex");
};

export const compareHashes = (
  first,
  second
) => {
  const firstBuffer = Buffer.from(
    first,
    "hex"
  );

  const secondBuffer = Buffer.from(
    second,
    "hex"
  );

  if (
    firstBuffer.length !==
    secondBuffer.length
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    firstBuffer,

    secondBuffer
  );
};