import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Mail,
  LogIn,
} from "lucide-react";

import toast from "react-hot-toast";
import AuthInput from "../../components/auth/AuthInput";
import PasswordInput from "../../components/auth/PasswordInput";
import AuthButton from "../../components/auth/AuthButton";
import AuthError from "../../components/auth/AuthError";
import useAuth from "../../hooks/useAuth";

import {
  validateLogin,
} from "../../utils/authValidation";

import {
  getAuthError,
  getRoleRedirect,
} from "../../utils/authUtils";

const Login = () => {
  const navigate = useNavigate();

  const location = useLocation();

  const {
    login,
    loading,
    initialized,
    isAuthenticated,
    user,
  } = useAuth();

  const [values, setValues] = useState({
    email:
      location.state?.email || "",

    password: "",
  });

  const [errors, setErrors] =
    useState({});

  const [serverError, setServerError] =
    useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setValues((previous) => ({
      ...previous,

      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,

      [name]: "",
    }));

    setServerError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const validationErrors =
      validateLogin(values);

    setErrors(validationErrors);

    setServerError(null);

    if (
      Object.keys(validationErrors).length
    ) {
      return;
    }

    try {
      const response = await login({
        email:
          values.email.trim().toLowerCase(),

        password:
          values.password,
      });

      toast.success(
        `Welcome back, ${response.data.user.name}!`
      );

      navigate(
        getRoleRedirect(
          response.data.user.role
        ),

        { replace: true }
      );
    } catch (error) {
      const normalized =
        getAuthError(error);

      if (
        normalized.code ===
        "EMAIL_NOT_VERIFIED"
      ) {
        toast.error(
          "Please verify your email address."
        );

        navigate(
          "/verify-email",

          {
            state: {
              email:
                values.email.trim(),

              resendAfter: 0,
            },
          }
        );

        return;
      }

      setServerError(normalized);
    }
  };

  if (isAuthenticated) {
    return (
      <Navigate
        to={getRoleRedirect(user.role)}
        replace
      />
    );
  }

  return (
    <div className="auth-form-content">
      <div className="auth-page-icon">
        <LogIn size={27} />
      </div>

      <div className="auth-heading">
        <span className="auth-eyebrow">
          WELCOME TO MAITHILI
        </span>

        <h1>Welcome Back</h1>

        <p>
          Sign in to continue your journey
          with Maithili.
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
          placeholder="Enter your email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          required
        />

        <PasswordInput
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          required
        />

        <div className="auth-forgot-row">
          <Link to="/forgot-password">
            Forgot password?
          </Link>
        </div>

        <AuthButton
          loading={loading}
          disabled={!initialized}
          loadingText="Signing in..."
        >
          Sign In
        </AuthButton>
      </form>

      <div className="auth-separator">
        <span />

        <p>New to Maithili?</p>

        <span />
      </div>

      <Link
        to="/register"
        className="auth-outline-button"
      >
        Create an Account
      </Link>

      <p className="auth-bottom-text">
        Want to sell on Maithili?{" "}

        <Link
          to="/register?role=seller"
        >
          Become a Seller
        </Link>
      </p>
    </div>
  );
};

export default Login;