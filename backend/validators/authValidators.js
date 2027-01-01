import {
  body,
  param,
} from "express-validator";

import {
  ROLES,
} from "../config/authConfig.js";


const emailValidator = () =>
  body("email")
    .isString()
    .withMessage("Email must be a string")
    .bail()
    .trim()
    .isLength({ max: 254 })
    .withMessage("Email is too long")
    .bail()
    .isEmail()
    .withMessage("Enter a valid email address")
    .bail()
    .customSanitizer((value) =>
      value.toLowerCase()
    );

const passwordValidator = (
  field = "password"
) =>
  body(field)
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .isLength({ min: 8 })
    .withMessage(
      "Password must contain at least 8 characters"
    )
    .bail()
    .custom((value) => {
      if (
        Buffer.byteLength(value, "utf8") > 72
      ) {
        throw new Error(
          "Password must not exceed 72 bytes"
        );
      }

      if (!value.trim()) {
        throw new Error(
          "Password cannot contain only spaces"
        );
      }

      return true;
    });

const existingPasswordValidator = (
  field = "password"
) =>
  body(field)
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .custom((value) => {
      if (
        Buffer.byteLength(value, "utf8") > 72
      ) {
        throw new Error("Invalid password length");
      }

      return true;
    });

const otpValidator = () =>
  body("otp")
    .isString()
    .withMessage("OTP must be a string")
    .bail()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage("Enter a valid six-digit OTP");

const nameValidator = () =>
  body("name")
    .isString()
    .withMessage("Name must be a string")
    .bail()
    .trim()
    .isLength({
      min: 2,
      max: 80,
    })
    .withMessage(
      "Name must contain 2 to 80 characters"
    );


export const registerValidator = [
  nameValidator(),

  emailValidator(),

  passwordValidator(),

  body("role")
    .optional()
    .isIn([
      ROLES.BUYER,
      ROLES.SELLER,
    ])
    .withMessage(
      "Only buyer and seller registration is allowed"
    ),

  body("acceptTerms")
    .custom((value) => value === true)
    .withMessage(
      "You must accept the terms and conditions"
    ),
];

export const verifyEmailValidator = [
  emailValidator(),

  otpValidator(),
];


export const resendOTPValidator = [
  emailValidator(),
];

export const loginValidator = [
  emailValidator(),

  existingPasswordValidator(),
]

export const forgotPasswordValidator = [
  emailValidator(),
];

export const resetPasswordValidator = [
  emailValidator(),

  otpValidator(),

  passwordValidator("newPassword"),
];


export const changePasswordValidator = [
  existingPasswordValidator(
    "currentPassword"
  ),

  passwordValidator("newPassword"),

  body("newPassword").custom(
    (value, { req }) => {
      if (
        value === req.body.currentPassword
      ) {
        throw new Error(
          "New password must be different from the current password"
        );
      }

      return true;
    }
  ),
];


export const updateProfileValidator = [
  nameValidator().optional(),

  body("phone")
    .optional()
    .isString()
    .withMessage("Phone must be a string")
    .bail()
    .trim()
    .matches(/^(?:\+?[0-9]{7,15})?$/)
    .withMessage(
      "Enter a valid phone number"
    ),
];

export const revokeSessionValidator = [
  param("id")
    .isMongoId()
    .withMessage("Invalid session ID"),
];