import {
  Navigate,
  Outlet,
} from "react-router-dom";

import {
  ShieldAlert,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../hooks/useAuth";

import AccountLoader from
  "../components/account/AccountLoader";

export default function ProtectedRoute() {
  const {
    initialized,
    loading,
    status,
    isAuthenticated,
    retrySession,
  } = useAuth();

  if (!initialized || loading) {
    return <AccountLoader />;
  }

  if (status === "unavailable") {
    return (
      <div className="account-state-page">
        <ShieldAlert size={48} />

        <h1>Connection Unavailable</h1>

        <p>
          We could not securely verify your
          account. Please check your connection.
        </p>

        <button
          type="button"
          className="account-button"
          onClick={async () => {
            try {
              await retrySession();
            } catch {
              toast.error(
                "Unable to restore your session."
              );
            }
          }}
        >
          <RefreshCw size={18} />

          Retry Connection
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  return <Outlet />;
}