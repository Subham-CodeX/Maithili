import { v2 as cloudinary } from "cloudinary";

import {
  getMediaRootFolder,
} from "./mediaConfig.js";

import ApiError from "../utils/ApiError.js";

let configured = false;

export const isCloudinaryConfigured = () => {
  return [
    process.env.CLOUDINARY_CLOUD_NAME,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_API_SECRET,
  ].every(
    (value) =>
      typeof value === "string" &&
      value.trim().length > 0
  );
};

export const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      "Cloud media storage is not configured",
      "MEDIA_STORAGE_UNAVAILABLE"
    );
  }

  getMediaRootFolder();

  cloudinary.config({
    cloud_name:
      process.env.CLOUDINARY_CLOUD_NAME.trim(),

    api_key:
      process.env.CLOUDINARY_API_KEY.trim(),

    api_secret:
      process.env.CLOUDINARY_API_SECRET.trim(),

    secure: true,
  });

  configured = true;

  return cloudinary;
};

export const getCloudinary = () => {
  if (!configured) {
    return configureCloudinary();
  }

  return cloudinary;
};

export const verifyCloudinaryConnection =
  async () => {
    try {
      const client = getCloudinary();

      const response =
        await client.api.ping();

      if (response?.status !== "ok") {
        throw new Error(
          "Unexpected Cloudinary response"
        );
      }

      return true;
    } catch {
      throw new ApiError(
        503,
        "Unable to connect to cloud media storage",
        "MEDIA_CONNECTION_FAILED"
      );
    }
  };

export default cloudinary;
