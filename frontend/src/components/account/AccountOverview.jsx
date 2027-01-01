import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  ShieldCheck,
  MailCheck,
  CalendarDays,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";

import {
  getRoleLabel,
  getRoleRedirect,
} from "../../utils/authUtils";

import {
  getAccountNavigation,
} from "../../utils/accountNavigation";

export default function AccountOverview({
  description,
}) {
  const { user } = useAuth();

  const base = getRoleRedirect(user.role);

  const navigation =
    getAccountNavigation(user.role)
      .filter((item) => item.to !== base);

  const joinedDate = user.createdAt
    ? new Date(user.createdAt)
        .toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
    : "Not available";

  return (
    <div className="account-page">

      <section className="account-welcome">
        <div>
          <span className="account-eyebrow">
            YOUR PERSONAL SPACE
          </span>

          <h1>
            Welcome, {user.name}!
          </h1>

          <p>{description}</p>

          <span className="account-role-badge">
            {getRoleLabel(user.role)} Account
          </span>
        </div>

        <div className="account-welcome-brand">
          <h2>মৈথিলী</h2>

          <span>WOVEN WITH GRACE</span>
        </div>
      </section>

      <section className="account-status-grid">

        <div className="account-card">
          <ShieldCheck size={26} />

          <span>Account Status</span>

          <h3>{user.accountStatus}</h3>
        </div>

        <div className="account-card">
          <MailCheck size={26} />

          <span>Email Status</span>

          <h3>
            {user.isEmailVerified
              ? "Verified"
              : "Not Verified"}
          </h3>
        </div>

        <div className="account-card">
          <CalendarDays size={26} />

          <span>Member Since</span>

          <h3>{joinedDate}</h3>
        </div>

      </section>

      <div className="account-section-heading">
        <span className="account-eyebrow">
          EXPLORE YOUR ACCOUNT
        </span>

        <h2>Quick Access</h2>
      </div>

      <section className="account-module-grid">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.to}
              to={item.to}
              className="account-module-card"
            >
              <div className="account-module-icon">
                <Icon size={24} />
              </div>

              <div>
                <h3>{item.label}</h3>

                <p>Explore this section</p>
              </div>

              <ArrowUpRight size={18} />
            </Link>
          );
        })}
      </section>

      <section className="account-security-banner">
        <ShieldCheck size={34} />

        <div>
          <h3>Your Account Security</h3>

          <p>
            Manage your password and review
            your active login sessions.
          </p>
        </div>

        <Link
          to={`${base}/security`}
          className="account-button-gold"
        >
          Manage Security
        </Link>
      </section>

    </div>
  );
}