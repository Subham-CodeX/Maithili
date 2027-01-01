import { useState } from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  Mail,
  KeyRound,
  ArrowLeft,
} from "lucide-react";

import toast from "react-hot-toast";

import AuthInput from "../../components/auth/AuthInput";

import AuthButton from "../../components/auth/AuthButton";

import AuthError from "../../components/auth/AuthError";

import authService from "../../services/authService";

import {
  isValidEmail,
} from "../../utils/authValidation";

import {
  getAuthError,
} from "../../utils/authUtils";

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [email, setEmail] =
    useState("");

  const [emailError, setEmailError] =
    useState("");

  const [serverError, setServerError] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setEmailError("");

    setServerError(null);

    if (!isValidEmail(email)) {
      setEmailError(
        "Enter a valid email address."
      );

      return;
    }

    try {
      setLoading(true);

      const normalizedEmail =
        email.trim().toLowerCase();

      const response =
        await authService.forgotPassword(
          normalizedEmail
        );

      toast.success(response.message);

      navigate(
        "/reset-password",

        {
          state: {
            email: normalizedEmail,

            resendAfter:
              response.data?.resendAfter ?? 60,
          },
        }
      );
    } catch (error) {
      setServerError(
        getAuthError(error)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form-content">
      <div className="auth-page-icon">
        <KeyRound size={29} />
      </div>

      <div className="auth-heading">
        <span className="auth-eyebrow">
          ACCOUNT RECOVERY
        </span>

        <h1>Forgot Password?</h1>

        <p>
          Enter your registered email address
          to request a password reset code.
        </p>
      </div>

      <AuthError error={serverError} />

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <AuthInput
          label="Email Address"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="Enter your registered email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);

            setEmailError("");

            setServerError(null);
          }}
          error={emailError}
          required
        />

        <AuthButton
          loading={loading}
          loadingText="Requesting code..."
        >
          Send Reset Code
        </AuthButton>
      </form>

      <div className="auth-info-box">
        If an eligible account exists,
        a password reset code will be
        sent to the registered email address.
      </div>

      <Link
        to="/login"
        className="auth-back-to-login"
      >
        <ArrowLeft size={17} />

        Back to Sign In
      </Link>
    </div>
  );
};

export default ForgotPassword;