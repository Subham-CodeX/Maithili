import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  UserRound,
  LogOut,
  ShieldCheck,
  Store,
  ShoppingBag,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";

import {
  getRoleLabel,
  getAuthError,
  getRoleRedirect,
} from "../../utils/authUtils";

import "../../styles/auth.css";

const AccountMenu = () => {
  const navigate = useNavigate();

  const menuRef = useRef(null);

  const triggerRef = useRef(null);

  const [open, setOpen] =
    useState(false);

  const {
    user,
    status,
    loading,
    initialized,
    isAuthenticated,
    logout,
    retrySession,
  } = useAuth();


  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target
        )
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);

        if (
          menuRef.current?.contains(
            document.activeElement
          )
        ) {
          triggerRef.current?.focus();
        }
      }
    };

    document.addEventListener(
      "pointerdown",

      handleOutsideClick
    );

    document.addEventListener(
      "keydown",

      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",

        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",

        handleKeyDown
      );
    };
  }, []);


  const handleLogout = async () => {
    try {
      await logout();

      setOpen(false);

      toast.success(
        "Logged out successfully."
      );

      navigate(
        "/",

        { replace: true }
      );
    } catch (error) {
      toast.error(
        getAuthError(error).message
      );
    }
  };

  const handleRetry = async () => {
    try {
      await retrySession();
    } catch {
      toast.error(
        "Unable to restore your session."
      );
    }
  };

  const RoleIcon =
    user?.role === "admin"
      ? ShieldCheck
      : user?.role === "seller"
        ? Store
        : ShoppingBag;

  if (!initialized) {
    return (
      <span
        className="auth-account-trigger"
        aria-label="Loading account"
      >
        <LoaderCircle
          size={22}
          className="auth-spinner"
        />
      </span>
    );
  }

  if (
    !isAuthenticated &&
    status !== "unavailable"
  ) {
    return (
      <Link
        to="/login"
        className="auth-account-trigger"
        aria-label="Sign in"
      >
        <UserRound size={23} />
      </Link>
    );
  }

  return (
    <div
      className="auth-account-menu"
      ref={menuRef}
    >
      <button
        ref={triggerRef}
        type="button"
        className="auth-account-trigger"
        aria-label="Account options"
        aria-expanded={open}
        onClick={() =>
          setOpen(
            (previous) => !previous
          )
        }
      >
        <UserRound size={23} />

        {isAuthenticated && (
          <span className="auth-account-dot" />
        )}
      </button>

      {open && (
        <div className="auth-account-dropdown">
          {status === "unavailable" ? (
            <>
              <div className="auth-account-details">
                <strong>
                  Connection unavailable
                </strong>

                <p>
                  Unable to check your
                  authentication session.
                </p>
              </div>

              <button
                type="button"
                className="auth-menu-item"
                disabled={loading}
                onClick={handleRetry}
              >
                <RefreshCw size={18} />

                Retry Connection
              </button>
            </>
          ) : (
            <>
              <div className="auth-account-details">
                <div className="auth-account-avatar">
                  {user?.name
                    ?.charAt(0)
                    .toUpperCase() || "M"}
                </div>

                <strong>{user?.name}</strong>

                <p>{user?.email}</p>

                <span className="auth-account-role">
                  <RoleIcon size={14} />

                  {getRoleLabel(
                    user?.role
                  )}
                </span>
              </div>

              <div className="auth-menu-divider" />

              <Link
                to={getRoleRedirect(user.role)}
                className="auth-menu-item"
                onClick={() => setOpen(false)}
              >
                <RoleIcon size={18} />

                My Dashboard
              </Link>

              <Link
                to={`${getRoleRedirect(user.role)}/profile`}
                className="auth-menu-item"
                onClick={() => setOpen(false)}
              >
                <UserRound size={18} />

                My Profile
              </Link>

              <Link
                to={`${getRoleRedirect(user.role)}/security`}
                className="auth-menu-item"
                onClick={() => setOpen(false)}
              >
                <ShieldCheck size={18} />

                Security Settings
              </Link>

              <Link
                to={`${getRoleRedirect(user.role)}/sessions`}
                className="auth-menu-item"
                onClick={() => setOpen(false)}
              >
                <RefreshCw size={18} />

                Active Sessions
              </Link>

              <div className="auth-menu-divider" />

              <button
                type="button"
                className="auth-menu-item auth-menu-logout"
                disabled={loading}
                onClick={handleLogout}
              >
                {loading ? (
                  <LoaderCircle
                    size={18}
                    className="auth-spinner"
                  />
                ) : (
                  <LogOut size={18} />
                )}

                {loading
                  ? "Signing out..."
                  : "Sign Out"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AccountMenu;