import "dotenv/config";

import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

import {
  ROLES,

  ACCOUNT_STATUS,

  validateAuthConfig,
} from "../config/authConfig.js";

const createAdmin = async () => {
  try {
    validateAuthConfig();

    const name = (
      process.env.ADMIN_NAME ||
      "Maithili Administrator"
    ).trim();

    const email = (
      process.env.ADMIN_EMAIL ||
      ""
    )
      .trim()
      .toLowerCase();

    const password =
      process.env.ADMIN_PASSWORD;


    if (
      !email ||
      !password
    ) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD are required"
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email
      )
    ) {
      throw new Error(
        "ADMIN_EMAIL is invalid"
      );
    }

    if (
      password.length < 12 ||
      Buffer.byteLength(
        password,
        "utf8"
      ) > 72 ||
      !password.trim()
    ) {
      throw new Error(
        "Admin password must contain at least 12 characters and must not exceed 72 bytes"
      );
    }

    await connectDB();
    await User.init();

    const existingUser =
      await User.findOne({
        email,
      });

    if (existingUser) {
      if (
        existingUser.role ===
        ROLES.ADMIN
      ) {
        console.log(
          "Admin account already exists."
        );

        console.log(
          "Existing credentials were not modified."
        );

        return;
      }

      throw new Error(
        "An account with this email already exists. Existing users cannot be promoted automatically."
      );
    }

    const admin =
      await User.create({
        name,
        email,
        password,
        role: ROLES.ADMIN,

        accountStatus:
          ACCOUNT_STATUS.ACTIVE,

        isEmailVerified: true,

        emailVerifiedAt:
          new Date(),

        termsAcceptedAt:
          new Date(),
      });

    console.log(
      "========================================"
    );

    console.log(
      "MAITHILI ADMIN CREATED"
    );

    console.log(
      `ID: ${admin._id}`
    );

    console.log(
      `Name: ${admin.name}`
    );

    console.log(
      `Email: ${admin.email}`
    );

    console.log(
      `Role: ${admin.role}`
    );

    console.log(
      `Status: ${admin.accountStatus}`
    );

    console.log(
      "========================================"
    );

    console.log(
      "Admin password is not displayed for security."
    );
  } catch (error) {
    console.error(
      "Admin creation failed:",

      error.message
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();