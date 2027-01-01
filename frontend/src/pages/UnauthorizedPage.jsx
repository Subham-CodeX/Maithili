import { Link } from "react-router-dom";

import {
  ShieldAlert,
  ArrowLeft,
  Home,
} from "lucide-react";

import useAuth from "../hooks/useAuth";

import {
  getRoleRedirect,
} from "../utils/authUtils";

export default function UnauthorizedPage() {
  const {
    user,
    isAuthenticated,
  } = useAuth();

  return (
    <div className="account-state-page">

      <div className="account-error-icon">
        <ShieldAlert size={52} />
      </div>

      <span className="account-eyebrow">
        ACCESS RESTRICTED
      </span>

      <h1>403</h1>

      <h2>Access Denied</h2>

      <p>
        Your account does not have permission
        to access this page.
      </p>

      <div className="account-actions">
        <Link
          className="account-button"
          to={
            isAuthenticated
              ? getRoleRedirect(user.role)
              : "/login"
          }
        >
          <ArrowLeft size={18} />

          {isAuthenticated
            ? "My Dashboard"
            : "Sign In"}
        </Link>

        <Link
          className="account-button-outline"
          to="/"
        >
          <Home size={18} />

          Homepage
        </Link>
      </div>
    </div>
  );
}