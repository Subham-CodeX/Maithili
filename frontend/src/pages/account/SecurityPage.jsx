import { useState } from "react";

import {
  useNavigate,
  Link,
} from "react-router-dom";

import {
  ShieldCheck,
  LockKeyhole,
  MonitorSmartphone,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";

import authService from
  "../../services/authService";

import {
  getAuthError,
  getRoleRedirect,
} from "../../utils/authUtils";

export default function SecurityPage() {
  const navigate = useNavigate();

  const {
    user,
    clearSession,
  } = useAuth();

  const [values, setValues] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = values;

    if (!currentPassword) {
      setError(
        "Enter your current password."
      );

      return;
    }

    if (
      newPassword.length < 8 ||
      !newPassword.trim() ||
      new TextEncoder().encode(newPassword)
        .length > 72
    ) {
      setError(
        "Use at least 8 characters and " +
        "no more than 72 UTF-8 bytes."
      );

      return;
    }

    if (newPassword === currentPassword) {
      setError(
        "Choose a different password."
      );

      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");

      return;
    }

    setSaving(true);
    setError("");

    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
      });

      clearSession();

      toast.success(
        "Password changed. Please sign in again."
      );

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      setError(
        getAuthError(error).message
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="account-page">

      <div className="account-page-heading">
        <span className="account-eyebrow">
          ACCOUNT PROTECTION
        </span>

        <h1>Security Settings</h1>

        <p>
          Keep your Maithili account secure.
        </p>
      </div>

      <section className="account-form-card">

        <h2>
          <LockKeyhole size={23} />

          Change Password
        </h2>

        <div className="account-notice">
          <ShieldCheck size={22} />

          <p>
            Changing your password will sign
            you out of all devices, including
            this device.
          </p>
        </div>

        {error && (
          <div
            className="account-form-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <form
          className="account-form account-form-narrow"
          onSubmit={handleSubmit}
        >
          {[
            [
              "currentPassword",
              "Current Password",
              "current-password",
            ],
            [
              "newPassword",
              "New Password",
              "new-password",
            ],
            [
              "confirmPassword",
              "Confirm New Password",
              "new-password",
            ],
          ].map(([name, label, autocomplete]) => (
            <label
              className="account-field"
              key={name}
            >
              <span>{label}</span>

              <input
                name={name}
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                autoComplete={autocomplete}
                value={values[name]}
                onChange={handleChange}
                required
                disabled={saving}
              />
            </label>
          ))}

          <label className="account-checkbox">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) =>
                setShowPassword(
                  event.target.checked
                )
              }
            />

            Show passwords
          </label>

          <button
            type="submit"
            className="account-button"
            disabled={saving}
          >
            <LockKeyhole size={18} />

            {saving
              ? "Updating Password..."
              : "Update Password"}
          </button>
        </form>
      </section>

      <section className="account-form-card">
        <h2>
          <MonitorSmartphone size={23} />

          Login Sessions
        </h2>

        <p>
          Review the devices signed into your
          account and remove unwanted sessions.
        </p>

        <Link
          className="account-button-outline"
          to={`${getRoleRedirect(user.role)}/sessions`}
        >
          Manage Active Sessions
        </Link>
      </section>

    </div>
  );
}