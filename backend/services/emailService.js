import axios from "axios";

import ApiError from "../utils/ApiError.js";

import {
  verificationEmailTemplate,

  passwordResetEmailTemplate,

  passwordChangedEmailTemplate,
} from "../utils/emailTemplates.js";

const BREVO_API_URL =
  "https://api.brevo.com/v3/smtp/email";


export const sendEmail = async ({
  to,
  name,
  subject,
  htmlContent,
  textContent,
}) => {
  if (
    !process.env.BREVO_API_KEY ||
    !process.env.EMAIL_FROM_ADDRESS
  ) {
    throw new ApiError(
      503,

      "Email service is not configured",

      "EMAIL_SERVICE_UNAVAILABLE"
    );
  }

  try {
    const response = await axios.post(
      BREVO_API_URL,

      {
        sender: {
          name:
            process.env.EMAIL_FROM_NAME ||
            "Maithili",

          email:
            process.env.EMAIL_FROM_ADDRESS,
        },

        to: [
          {
            email: to,

            name: name || "Customer",
          },
        ],

        subject,

        htmlContent,

        ...(textContent && {
          textContent,
        }),
      },

      {
        headers: {
          accept: "application/json",

          "api-key":
            process.env.BREVO_API_KEY,

          "content-type":
            "application/json",
        },

        timeout: 15000,
      }
    );

    return {
      success: true,

      messageId:
        response.data?.messageId,
    };
  } catch (error) {
    console.error(
      "Brevo email delivery failed:",

      error.response?.status ||
        error.code ||
        "UNKNOWN_ERROR"
    );

    throw new ApiError(
      503,

      "Unable to send email. Please try again later.",

      "EMAIL_DELIVERY_FAILED"
    );
  }
};

// ============================================
// VERIFICATION EMAIL
// ============================================

export const sendVerificationEmail =
  async ({
    email,
    name,
    otp,
  }) => {
    return sendEmail({
      to: email,

      name,

      subject:
        "Verify your Maithili account",

      htmlContent:
        verificationEmailTemplate({
          name,
          otp,
        }),

      textContent:
        `Your Maithili verification code is ${otp}. Do not share it.`,
    });
  };

// ============================================
// PASSWORD RESET EMAIL
// ============================================

export const sendPasswordResetEmail =
  async ({
    email,
    name,
    otp,
  }) => {
    return sendEmail({
      to: email,

      name,

      subject:
        "Reset your Maithili password",

      htmlContent:
        passwordResetEmailTemplate({
          name,
          otp,
        }),

      textContent:
        `Your Maithili password reset code is ${otp}. Do not share it.`,
    });
  };

// ============================================
// PASSWORD CHANGED EMAIL
// ============================================

export const sendPasswordChangedEmail =
  async ({
    email,
    name,
  }) => {
    return sendEmail({
      to: email,

      name,

      subject:
        "Your Maithili password was changed",

      htmlContent:
        passwordChangedEmailTemplate({
          name,
        }),

      textContent:
        "Your Maithili password has been changed.",
    });
  };