import { useState } from "react";

import {
  Outlet,
  useNavigate,
  Link,
} from "react-router-dom";

import {
  Menu,
  UserRound,
  ShieldCheck,
} from "lucide-react";

import toast from "react-hot-toast";
import useAuth from "../hooks/useAuth";

import AccountSidebar from
  "../components/account/AccountSidebar";

import {
  getAuthError,
  getRoleLabel,
  getRoleRedirect,
} from "../utils/authUtils";

import "../styles/account.css";

export default function AccountLayout() {
  const navigate = useNavigate();

  const { user, sessionId, logout } =
    useAuth();

  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  const handleLogout = async () => {
    try {
      await logout();

      toast.success(
        "Signed out successfully."
      );

      navigate("/", {
        replace: true,
      });
    } catch (error) {
      toast.error(
        getAuthError(error).message
      );
    }
  };

  return (
    <div className="account-layout">

      {sidebarOpen && (
        <button
          type="button"
          className="account-overlay"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <AccountSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="account-main">

        <header className="account-topbar">
          <div className="account-topbar-left">

            <button
              type="button"
              className="account-mobile-menu"
              aria-label="Open account navigation"
              aria-expanded={sidebarOpen}
              aria-controls="account-sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>

            <div>
              <span className="account-eyebrow">
                MAITHILI
              </span>

              <h2>
                {getRoleLabel(user.role)} Panel
              </h2>
            </div>
          </div>

          <div className="account-topbar-right">
            <span className="account-secure-label">
              <ShieldCheck size={17} />

              Secure Account
            </span>

            <Link
              to={`${getRoleRedirect(user.role)}/profile`}
              className="account-icon-button"
              aria-label="My profile"
            >
              <UserRound size={22} />
            </Link>
          </div>
        </header>

        <main
          className="account-content"
          key={`${user.id}:${sessionId}`}
        >
          <Outlet />
        </main>

        <footer className="account-footer">
          © {new Date().getFullYear()} Maithili.
          All rights reserved.
        </footer>
      </div>
    </div>
  );
}