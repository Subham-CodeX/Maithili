import { useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  MailCheck,
  Mail,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";
import AuthInput from "../../components/auth/AuthInput";
import OTPInput from "../../components/auth/OTPInput";
import AuthButton from "../../components/auth/AuthButton";
import AuthError from "../../components/auth/AuthError";
import useCountdown from "../../hooks/useCountdown";
import authService from "../../services/authService";

import {
  isValidEmail,
  isValidOTP,
} from "../../utils/authValidation";

import {
  getAuthError,
  formatCountdown,
} from "../../utils/authUtils";

const VerifyEmail = () => {
  const navigate = useNavigate();

  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.email || ""
  );

  const [otp, setOTP] =
    useState("");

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


  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || resending) return;

    const validationErrors = {};

    if (!isValidEmail(email)) {
      validationErrors.email =
        "Enter a valid email address.";
    }

    if (!isValidOTP(otp)) {
      validationErrors.otp =
        "Enter your six-digit verification code.";
    }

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
        await authService.verifyEmail({
          email:
            email.trim().toLowerCase(),

          otp,
        });

      toast.success(
        response.message ||
        "Email verified successfully!"
      );

      navigate(
        "/login",

        {
          replace: true,

          state: {
            email:
              email.trim().toLowerCase(),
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
      resending ||
      loading
    ) {
      return;
    }

    if (!isValidEmail(email)) {
      setErrors({
        email:
          "Enter a valid email address.",
      });

      return;
    }

    try {
      setResending(true);

      setServerError(null);

      const response =
        await authService.resendOTP(
          email.trim().toLowerCase()
        );

      countdown.start(
        response.data?.resendAfter ?? 60
      );

      setOTP("");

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
        <MailCheck size={30} />
      </div>

      <div className="auth-heading">
        <span className="auth-eyebrow">
          SECURE YOUR ACCOUNT
        </span>

        <h1>Verify Your Email</h1>

        <p>
          Enter the six-digit verification
          code sent to your email address.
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
          value={email}
          disabled={loading || resending}
          onChange={(event) => {
            setEmail(event.target.value);

            setOTP("");

            setErrors({});

            setServerError(null);
          }}
          error={errors.email}
          placeholder="Enter your email"
          required
        />

        <div className="auth-field">
          <label className="auth-label">
            Verification Code
          </label>

          <OTPInput
            value={otp}
            onChange={(value) => {
              setOTP(value);

              setErrors((previous) => ({
                ...previous,

                otp: "",
              }));

              setServerError(null);
            }}
            error={errors.otp}
            disabled={loading || resending}
          />
        </div>

        <AuthButton
          loading={loading}
          disabled={
            otp.length !== 6 ||
            resending
          }
          loadingText="Verifying..."
        >
          Verify Email
        </AuthButton>
      </form>

      <div className="auth-resend-section">
        <p>
          Didn't receive the code?
        </p>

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
            disabled={
              resending || loading
            }
            onClick={handleResend}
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
              : "Resend Verification Code"}
          </button>
        )}
      </div>

      <p className="auth-bottom-text">
        Already verified?{" "}

        <Link to="/login">
          Sign In
        </Link>
      </p>
    </div>
  );
};

export default VerifyEmail;