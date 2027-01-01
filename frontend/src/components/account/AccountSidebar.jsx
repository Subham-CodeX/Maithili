import {
  NavLink,
  Link,
} from "react-router-dom";

import {
  LogOut,
  X,
  Home,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";

import {
  getRoleLabel,
} from "../../utils/authUtils";

import {
  getAccountNavigation,
} from "../../utils/accountNavigation";

export default function AccountSidebar({
  open,
  onClose,
  onLogout,
}) {
  const { user, loading } = useAuth();

  const navigation =
    getAccountNavigation(user.role);

  return (
    <aside
      id="account-sidebar"
      className={
        `account-sidebar ${open ? "is-open" : ""}`
      }
    >
      <div className="account-sidebar-brand">
        <Link to="/" onClick={onClose}>
          <h2>মৈথিলী</h2>

          <span>MAITHILI</span>
        </Link>

        <button
          type="button"
          className="account-mobile-close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={22} />
        </button>
      </div>

      <div className="account-sidebar-user">
        <div className="account-avatar">
          {user.name?.charAt(0).toUpperCase()
            || "M"}
        </div>

        <h3>{user.name}</h3>

        <p>{user.email}</p>

        <span className="account-role-badge">
          {getRoleLabel(user.role)}
        </span>
      </div>

      <div className="account-sidebar-label">
        ACCOUNT MENU
      </div>

      <nav className="account-navigation">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `account-nav-link ${
                  isActive ? "active" : ""
                }`
              }
            >
              <Icon size={19} />

              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="account-sidebar-bottom">
        <Link
          to="/"
          className="account-nav-link"
        >
          <Home size={19} />

          Back to Website
        </Link>

        <button
          type="button"
          className="account-nav-link"
          onClick={onLogout}
          disabled={loading}
        >
          <LogOut size={19} />

          {loading
            ? "Signing out..."
            : "Sign Out"}
        </button>
      </div>
    </aside>
  );
}