import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  UserRound,
  Mail,
  ShoppingBag,
  Store,
  UserPlus,
} from "lucide-react";

import toast from "react-hot-toast";
import AuthInput from "../../components/auth/AuthInput";
import PasswordInput from "../../components/auth/PasswordInput";
import PasswordStrength from "../../components/auth/PasswordStrength";
import AuthButton from "../../components/auth/AuthButton";
import AuthError from "../../components/auth/AuthError";
import authService from "../../services/authService";
import useAuth from "../../hooks/useAuth";

import {
  validateRegister,
} from "../../utils/authValidation";

import {
  getAuthError,
} from "../../utils/authUtils";

const Register = () => {
  const navigate = useNavigate();

  const [searchParams] =
    useSearchParams();

  const {
    isAuthenticated,
    initialized,
  } = useAuth();

  const [values, setValues] =
    useState({
      name: "",

      email: "",

      password: "",

      confirmPassword: "",

      role:
        searchParams.get("role") ===
        "seller"
          ? "seller"
          : "buyer",

      acceptTerms: false,
    });

  const [errors, setErrors] =
    useState({});

  const [loading, setLoading] =
    useState(false);

  const [serverError, setServerError] =
    useState(null);

  const [showTerms, setShowTerms] =
    useState(false);

  const handleChange = (event) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    setValues((previous) => ({
      ...previous,

      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));

    setErrors((previous) => ({
      ...previous,

      [name]: "",
    }));

    setServerError(null);
  };

  const selectRole = (role) => {
    setValues((previous) => ({
      ...previous,

      role,
    }));
  };


  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const validationErrors =
      validateRegister(values);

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
        await authService.register({
          name: values.name.trim(),

          email:
            values.email.trim().toLowerCase(),

          password: values.password,

          role: values.role,

          acceptTerms:
            values.acceptTerms,
        });

      if (
        response.data.otpSent === false
      ) {
        toast.error(
          "Account created. Please request a verification code."
        );
      } else {
        toast.success(
          "Account created successfully!"
        );
      }

      navigate(
        "/verify-email",

        {
          replace: true,

          state: {
            email: response.data.email,

            resendAfter:
              response.data.otpSent === false
                ? 0
                : response.data.resendAfter ?? 60,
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

  if (isAuthenticated) {
    return (
      <Navigate to="/" replace />
    );
  }

  return (
    <div className="auth-form-content">
      <div className="auth-page-icon">
        <UserPlus size={27} />
      </div>

      <div className="auth-heading">
        <span className="auth-eyebrow">
          JOIN OUR COMMUNITY
        </span>

        <h1>Create an Account</h1>

        <p>
          Begin your Maithili journey today.
        </p>
      </div>

      <AuthError error={serverError} />

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        noValidate
      >

        <div className="auth-field">
          <label className="auth-label">
            Select Account Type
          </label>

          <div
            className="auth-role-grid"
            role="group"
            aria-label="Account type"
          >
            <button
              type="button"
              aria-pressed={
                values.role === "buyer"
              }
              className={`auth-role-card ${
                values.role === "buyer"
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                selectRole("buyer")
              }
            >
              <ShoppingBag size={25} />

              <strong>Buyer</strong>

              <span>
                Discover and shop
              </span>
            </button>

            <button
              type="button"
              aria-pressed={
                values.role === "seller"
              }
              className={`auth-role-card ${
                values.role === "seller"
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                selectRole("seller")
              }
            >
              <Store size={25} />

              <strong>Seller</strong>

              <span>
                Grow your business
              </span>
            </button>
          </div>
        </div>

        {values.role === "seller" && (
          <div className="auth-info-box">
            Seller accounts require business
            verification and approval before
            publishing products.
          </div>
        )}

        <AuthInput
          label="Full Name"
          name="name"
          icon={UserRound}
          placeholder="Enter your full name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          required
        />

        <AuthInput
          label="Email Address"
          name="email"
          type="email"
          icon={Mail}
          placeholder="Enter your email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          required
        />

        <div>
          <PasswordInput
            name="password"
            placeholder="Create a password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            required
          />

          <PasswordStrength
            password={values.password}
          />
        </div>

        <PasswordInput
          label="Confirm Password"
          name="confirmPassword"
          placeholder="Confirm your password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          required
        />


        <div>
          <div className="auth-terms">
            <input
              id="acceptTerms"
              type="checkbox"
              name="acceptTerms"
              checked={values.acceptTerms}
              onChange={handleChange}
            />

            <label htmlFor="acceptTerms">
              I accept the{" "}

              <button
                type="button"
                className="auth-text-button"
                onClick={() =>
                  setShowTerms(
                    (previous) => !previous
                  )
                }
              >
                Development Terms & Conditions
              </button>
            </label>
          </div>

          {showTerms && (
            <div className="auth-info-box">
              Maithili is currently under
              development. Use this registration
              for testing only. Do not submit
              real payment or business documents.
              Final platform terms and privacy
              policies will be provided before
              public launch.
            </div>
          )}

          {errors.acceptTerms && (
            <span className="auth-field-error">
              {errors.acceptTerms}
            </span>
          )}
        </div>

        <AuthButton
          loading={loading}
          disabled={!initialized}
          loadingText="Creating account..."
        >
          Create Account
        </AuthButton>
      </form>

      <p className="auth-bottom-text">
        Already have an account?{" "}

        <Link to="/login">
          Sign In
        </Link>
      </p>
    </div>
  );
};

export default Register;