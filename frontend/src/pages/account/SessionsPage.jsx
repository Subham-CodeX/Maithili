import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  Monitor,
  Smartphone,
  RefreshCw,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import toast from "react-hot-toast";

import authService from
  "../../services/authService";

import {
  invalidateAuthRequests,
  waitForAuthRefresh,
} from "../../services/api";

import useAuth from "../../hooks/useAuth";

import {
  getAuthError,
} from "../../utils/authUtils";

const formatDate = (value) => {
  if (!value) return "Not available";

  return new Date(value)
    .toLocaleString("en-IN");
};

const getDevice = (userAgent = "") => {
  const ua = String(userAgent);

  let browser = "Unknown browser";
  let os = "Unknown device";

  if (/Edg\//i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/OPR\//i.test(ua)) {
    browser = "Opera";
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browser = "Firefox";
  } else if (/Chrome|CriOS/i.test(ua)) {
    browser = "Chrome";
  } else if (/Safari/i.test(ua)) {
    browser = "Safari";
  }

  if (/Android/i.test(ua)) {
    os = "Android";
  } else if (/iPhone|iPad/i.test(ua)) {
    os = "iOS";
  } else if (/Windows/i.test(ua)) {
    os = "Windows";
  } else if (/Macintosh|Mac OS/i.test(ua)) {
    os = "macOS";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  return {
    name: `${browser} on ${os}`,

    mobile: /Android|iPhone|iPad/i.test(ua),
  };
};

export default function SessionsPage() {
  const navigate = useNavigate();

  const {
    clearSession,
  } = useAuth();

  const [sessions, setSessions] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState("");

  const [error, setError] =
    useState("");

// ============================================
// INITIAL SESSION LOADING
// ============================================

useEffect(() => {
  const controller = new AbortController();

  authService
    .getSessions()
    .then((response) => {
      if (controller.signal.aborted) return;

      setSessions(
        response.data.sessions || []
      );
    })
    .catch((error) => {
      if (controller.signal.aborted) return;

      setError(
        getAuthError(error).message
      );
    })
    .finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    });

  return () => {
    controller.abort();
  };
}, []);


const handleRefresh = async () => {
  if (loading || busy) return;

  setLoading(true);
  setError("");

  try {
    const response =
      await authService.getSessions();

    setSessions(
      response.data.sessions || []
    );
  } catch (error) {
    setError(
      getAuthError(error).message
    );
  } finally {
    setLoading(false);
  }
};

  const handleRevoke = async (session) => {
    if (busy || loading) return;

    const confirmed = window.confirm(
      session.isCurrent
        ? "Sign out of this device?"
        : "Revoke this login session?"
    );

    if (!confirmed) return;

    setBusy(session.id);

    try {
      if (session.isCurrent) {
        await waitForAuthRefresh();
      }

      const response =
        await authService.revokeSession(
          session.id
        );

      if (response.data.isCurrentSession) {
        invalidateAuthRequests();

        clearSession();

        toast.success(
          "Current session ended."
        );

        navigate("/login", {
          replace: true,
        });

        return;
      }

      setSessions((previous) =>
        previous.filter(
          (item) => item.id !== session.id
        )
      );

      toast.success(
        "Session revoked successfully."
      );
    } catch (error) {
      toast.error(
        getAuthError(error).message
      );
    } finally {
      setBusy("");
    }
  };

  const handleLogoutAll = async () => {
    if (busy || loading) return;

    if (
      !window.confirm(
        "Sign out of every device, " +
        "including this device?"
      )
    ) {
      return;
    }

    setBusy("all");

    try {
      await authService.logoutAll();

      clearSession();

      toast.success(
        "All sessions have been revoked."
      );

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      toast.error(
        getAuthError(error).message
      );
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="account-page">

      <div className="account-page-heading">
        <span className="account-eyebrow">
          DEVICE MANAGEMENT
        </span>

        <h1>Active Sessions</h1>

        <p>
          Review and manage devices currently
          signed into your Maithili account.
        </p>
      </div>

      <section className="account-form-card">

        <div className="account-section-row">
          <h2>
            <ShieldCheck size={23} />

            Your Devices
          </h2>

          <button
            type="button"
            className="account-button-outline"
            onClick={handleRefresh}
            disabled={loading || Boolean(busy)}
          >
            <RefreshCw size={17} />

            Refresh
          </button>
        </div>

        {loading && (
          <p role="status">
            Loading active sessions...
          </p>
        )}

        {error && (
          <div
            className="account-form-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {!loading &&
          !error &&
          sessions.length === 0 && (
            <p>No active sessions found.</p>
          )}

        {!loading &&
          !error &&
          sessions.map((session) => {
            const device =
              getDevice(session.userAgent);

            const Icon = device.mobile
              ? Smartphone
              : Monitor;

            return (
              <article
                className="account-session-card"
                key={session.id}
              >
                <div className="account-module-icon">
                  <Icon size={27} />
                </div>

                <div className="account-session-details">
                  <h3>{device.name}</h3>

                  {session.isCurrent && (
                    <span className="account-current-session">
                      Current Session
                    </span>
                  )}

                  <p>
                    IP Address:{" "}
                    {session.ipAddress ||
                      "Not available"}
                  </p>

                  <p>
                    Signed in:{" "}
                    {formatDate(session.createdAt)}
                  </p>

                  <p>
                    Last active:{" "}
                    {formatDate(session.lastUsedAt)}
                  </p>

                  <p>
                    Expires:{" "}
                    {formatDate(session.expiresAt)}
                  </p>
                </div>

                <button
                  type="button"
                  className="account-danger-outline"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    handleRevoke(session)
                  }
                >
                  {busy === session.id
                    ? "Revoking..."
                    : session.isCurrent
                      ? "Sign Out"
                      : "Revoke"}
                </button>
              </article>
            );
          })}
      </section>

      <section className="account-form-card">
        <h2>
          <LogOut size={22} />

          Sign Out Everywhere
        </h2>

        <p>
          End all active login sessions
          associated with your account.
        </p>

        <button
          type="button"
          className="account-danger-button"
          disabled={loading || Boolean(busy)}
          onClick={handleLogoutAll}
        >
          <LogOut size={18} />

          {busy === "all"
            ? "Signing out..."
            : "Sign Out All Devices"}
        </button>
      </section>

    </div>
  );
}