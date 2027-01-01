import { useState } from "react";

import {
  useDispatch,
} from "react-redux";

import {
  UserRound,
  Save,
  MailCheck,
  LockKeyhole,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";

import authService from
  "../../services/authService";

import {
  setAuthUser,
} from "../../features/auth/authSlice";

import {
  getAuthError,
  getRoleLabel,
} from "../../utils/authUtils";

import { store } from "../../app/store";

export default function ProfilePage() {
  const dispatch = useDispatch();

  const { user, sessionId } = useAuth();

  const [values, setValues] = useState({
    name: user.name || "",
    phone: user.phone || "",
  });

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

    const name = values.name.trim();
    const phone = values.phone.trim();

    if (name.length < 2 || name.length > 80) {
      setError(
        "Name must contain 2 to 80 characters."
      );

      return;
    }

    if (
      phone &&
      !/^\+?[0-9]{7,15}$/.test(phone)
    ) {
      setError(
        "Enter a valid phone number."
      );

      return;
    }

    setSaving(true);
    setError("");

    try {
      const response =
        await authService.updateProfile({
          name,
          phone,
        });

      const currentAuth =
        store.getState().auth;

      if (
        currentAuth.status !== "authenticated" ||
        currentAuth.user?.id !== user.id ||
        currentAuth.sessionId !== sessionId
      ) {
        return;
      }

      const updatedUser = response.data.user;

      dispatch(setAuthUser(updatedUser));

      setValues({
        name: updatedUser.name || "",
        phone: updatedUser.phone || "",
      });

      toast.success(
        "Profile updated successfully."
      );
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
          PERSONAL INFORMATION
        </span>

        <h1>My Profile</h1>

        <p>
          Manage your personal information
          and account details.
        </p>
      </div>

      <section className="account-form-card">

        <div className="account-profile-header">
          <div className="account-avatar large">
            {user.name?.charAt(0).toUpperCase()
              || "M"}
          </div>

          <div>
            <h2>{user.name}</h2>

            <p>{user.email}</p>

            <span className="account-role-badge">
              {getRoleLabel(user.role)}
            </span>
          </div>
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
          className="account-form"
          onSubmit={handleSubmit}
        >
          <div className="account-field-grid">

            <label className="account-field">
              <span>Full Name</span>

              <input
                name="name"
                value={values.name}
                onChange={handleChange}
                minLength={2}
                maxLength={80}
                autoComplete="name"
                required
                disabled={saving}
              />
            </label>

            <label className="account-field">
              <span>Phone Number</span>

              <input
                name="phone"
                type="tel"
                value={values.phone}
                onChange={handleChange}
                placeholder="+91XXXXXXXXXX"
                autoComplete="tel"
                disabled={saving}
              />
            </label>

            <label className="account-field">
              <span>Email Address</span>

              <input
                type="email"
                value={user.email}
                readOnly
              />

              <small className="account-field-note">
                <MailCheck size={15} />

                {user.isEmailVerified
                  ? "Verified email address"
                  : "Email not verified"}
              </small>
            </label>

            <label className="account-field">
              <span>Account Role</span>

              <input
                value={getRoleLabel(user.role)}
                readOnly
              />

              <small className="account-field-note">
                <LockKeyhole size={15} />

                Account role cannot be edited
              </small>
            </label>

          </div>

          <div className="account-actions">
            <button
              type="submit"
              className="account-button"
              disabled={saving}
            >
              <Save size={18} />

              {saving
                ? "Saving Changes..."
                : "Save Changes"}
            </button>

            <button
              type="button"
              className="account-button-outline"
              disabled={saving}
              onClick={() => {
                setValues({
                  name: user.name || "",
                  phone: user.phone || "",
                });

                setError("");
              }}
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      <section className="account-form-card">
        <h2>
          <UserRound size={21} />

          Account Information
        </h2>

        <div className="account-info-row">
          <span>Account Status</span>

          <strong>{user.accountStatus}</strong>
        </div>

        <div className="account-info-row">
          <span>Member Since</span>

          <strong>
            {user.createdAt
              ? new Date(user.createdAt)
                  .toLocaleDateString("en-IN")
              : "Not available"}
          </strong>
        </div>

        <div className="account-info-row">
          <span>Last Login</span>

          <strong>
            {user.lastLoginAt
              ? new Date(user.lastLoginAt)
                  .toLocaleString("en-IN")
              : "Not available"}
          </strong>
        </div>
      </section>

    </div>
  );
}