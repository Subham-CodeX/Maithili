import {
  Navigate,
  Outlet,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";

import {
  getRoleRedirect,
} from "../utils/authUtils";

import AccountLoader from
  "../components/account/AccountLoader";

export default function GuestRoute() {
  const {
    initialized,
    loading,
    status,
    isAuthenticated,
    user,
    retrySession,
  } = useAuth();

  if (!initialized) {
    return <AccountLoader />;
  }

  if (status === "unavailable") {
    return (
      <div className="account-state-page">
        <h1>Unable to Verify Session</h1>

        <p>
          Please restore your connection
          before continuing.
        </p>

        <button
          className="account-button"
          disabled={loading}
          onClick={() =>
            retrySession().catch(() => {})
          }
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={getRoleRedirect(user.role)}
        replace
      />
    );
  }

  return <Outlet />;
}