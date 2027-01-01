import {
  Link,
  Outlet,
} from "react-router-dom";

import {
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Heart,
} from "lucide-react";

import "../styles/auth.css";

const AuthLayout = () => {
  return (
    <div className="auth-page">

      <header className="auth-header">
        <Link
          to="/"
          className="auth-brand"
        >
          <span className="auth-brand-bengali">
            মৈথিলী
          </span>

          <span className="auth-brand-english">
            MAITHILI
          </span>
        </Link>

        <Link
          to="/"
          className="auth-back-link"
        >
          <ArrowLeft size={17} />

          Back to Home
        </Link>
      </header>


      <main className="auth-main">

        <aside className="auth-brand-panel">
          <div className="auth-brand-border" />

          <div className="auth-brand-content">
            <div className="auth-lotus">
              <svg
                viewBox="0 0 180 100"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M90 80 Q45 38 90 6 Q135 38 90 80Z" />

                <path d="M90 80 Q30 85 20 30 Q75 30 90 80Z" />

                <path d="M90 80 Q150 85 160 30 Q105 30 90 80Z" />

                <path d="M90 80 Q30 100 5 60 Q50 45 90 80Z" />

                <path d="M90 80 Q150 100 175 60 Q130 45 90 80Z" />
              </svg>
            </div>

            <h2>মৈথিলী</h2>

            <span className="auth-brand-title">
              MAITHILI
            </span>

            <div className="auth-gold-divider">
              <span />

              <i />

              <span />
            </div>

            <p className="auth-brand-tagline">
              WOVEN WITH GRACE
            </p>

            <h3>
              Tradition Woven
              <br />
              in Elegance.
            </h3>

            <p className="auth-brand-description">
              Discover the timeless beauty of
              Indian craftsmanship, exquisite
              sarees and graceful traditions.
            </p>

            <div className="auth-brand-features">
              <div>
                <ShieldCheck size={21} />

                Secure Account
              </div>

              <div>
                <Sparkles size={21} />

                Timeless Collections
              </div>

              <div>
                <Heart size={21} />

                Crafted with Love
              </div>
            </div>
          </div>
        </aside>


        <section className="auth-form-panel">
          <div className="auth-form-container">
            <Outlet />
          </div>
        </section>
      </main>


      <footer className="auth-footer">
        <span>
          © {new Date().getFullYear()} Maithili.
          All rights reserved.
        </span>

        <span>
          Tradition Woven in Elegance
        </span>
      </footer>
    </div>
  );
};

export default AuthLayout;