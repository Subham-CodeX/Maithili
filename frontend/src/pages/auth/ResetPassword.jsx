import { useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useDispatch } from "react-redux";

import {
  Mail,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";
import AuthInput from "../../components/auth/AuthInput";
import PasswordInput from "../../components/auth/PasswordInput";
import PasswordStrength from "../../components/auth/PasswordStrength";
import OTPInput from "../../components/auth/OTPInput";
import AuthButton from "../../components/auth/AuthButton";
import AuthError from "../../components/auth/AuthError";
import authService from "../../services/authService";
import useCountdown from "../../hooks/useCountdown";

import {
  clearAuthentication,
} from "../../features/auth/authSlice";

import {
  validateResetPassword,
  isValidEmail,
} from "../../utils/authValidation";

import {
  getAuthError,
  formatCountdown,
} from "../../utils/authUtils";

const ResetPassword = () => {
  const location = useLocation();

  const navigate = useNavigate();

  const dispatch = useDispatch();

  const [values, setValues] =
    useState({
      email:
        location.state?.email || "",

      otp: "",

      newPassword: "",

      confirmPassword: "",
    });

  const [errors, setErrors] =
    useState({});

  const [loading, setLoading] =
    useState(false);

  const [resending, setResending] =
    useState(false);

  const [serverError, setServerError] =
    useState(null);

  const countdown = useCountdown(
    location.state?.resendAfter || 0
  );

  const handleChange = (event) => {
    const { name, value } =
      event.target;

    setValues((previous) => ({
      ...previous,

      [name]: value,

      ...(name === "email"
        ? { otp: "" }
        : {}),
    }));

    setErrors((previous) => ({
      ...previous,

      [name]: "",
    }));

    setServerError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || resending) return;

    const validationErrors =
      validateResetPassword(values);

    setErrors(validationErrors);

    setServerError(null);

    if (
      Object.keys(validationErrors).length
    ) {
      return;
    }

    try {
      setLoading(true);

      const response =
        await authService.resetPassword({
          email:
            values.email.trim().toLowerCase(),

          otp: values.otp,

          newPassword:
            values.newPassword,
        });

      dispatch(
        clearAuthentication()
      );

      toast.success(
        response.message ||
        "Password reset successfully."
      );

      navigate(
        "/login",

        {
          replace: true,

          state: {
            email:
              values.email.trim().toLowerCase(),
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


  const handleResend = async () => {
    if (
      countdown.isRunning ||
      loading ||
      resending
    ) {
      return;
    }

    if (!isValidEmail(values.email)) {
      setErrors((previous) => ({
        ...previous,

        email:
          "Enter a valid email address.",
      }));

      return;
    }

    try {
      setResending(true);

      setServerError(null);

      const response =
        await authService.forgotPassword(
          values.email.trim().toLowerCase()
        );

      countdown.start(
        response.data?.resendAfter ?? 60
      );

      setValues((previous) => ({
        ...previous,

        otp: "",
      }));

      toast.success(response.message);
    } catch (error) {
      setServerError(
        getAuthError(error)
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-form-content">
      <div className="auth-page-icon">
        <ShieldCheck size={29} />
      </div>

      <div className="auth-heading">
        <span className="auth-eyebrow">
          ACCOUNT SECURITY
        </span>

        <h1>Reset Password</h1>

        <p>
          Verify your recovery code and
          create a new secure password.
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
          name="email"
          type="email"
          icon={Mail}
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          disabled={loading || resending}
          required
        />

        <div className="auth-field">
          <label className="auth-label">
            Password Reset Code
          </label>

          <OTPInput
            value={values.otp}
            onChange={(otp) => {
              setValues((previous) => ({
                ...previous,

                otp,
              }));

              setErrors((previous) => ({
                ...previous,

                otp: "",
              }));

              setServerError(null);
            }}
            error={errors.otp}
            disabled={loading || resending}
          />

          <div className="auth-resend-section">
            {countdown.isRunning ? (
              <span className="auth-countdown">
                Resend code in{" "}

                {formatCountdown(
                  countdown.seconds
                )}
              </span>
            ) : (
              <button
                type="button"
                className="auth-text-button"
                onClick={handleResend}
                disabled={
                  loading || resending
                }
              >
                <RefreshCw
                  size={16}
                  className={
                    resending
                      ? "auth-spinner"
                      : ""
                  }
                />

                {resending
                  ? "Requesting code..."
                  : "Resend Reset Code"}
              </button>
            )}
          </div>
        </div>

        <div>
          <PasswordInput
            label="New Password"
            name="newPassword"
            autoComplete="new-password"
            placeholder="Create a new password"
            value={values.newPassword}
            onChange={handleChange}
            error={errors.newPassword}
            required
          />

          <PasswordStrength
            password={values.newPassword}
          />
        </div>

        <PasswordInput
          label="Confirm New Password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Confirm new password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          required
        />

        <AuthButton
          loading={loading}
          disabled={resending}
          loadingText="Resetting password..."
        >
          Reset Password
        </AuthButton>
      </form>

      <div className="auth-info-box">
        Resetting your password will sign
        you out from all previously
        authenticated devices.
      </div>

      <p className="auth-bottom-text">
        Remember your password?{" "}

        <Link to="/login">
          Sign In
        </Link>
      </p>
    </div>
  );
};

export default ResetPassword;