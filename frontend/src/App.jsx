import {
  Routes,
  Route,
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import Home from "./pages/buyer/Home";
import AdminDashboard from "./pages/admin/AdminDashboard";
import SellerDashboard from "./pages/seller/SellerDashboard";
import ComingSoon from "./pages/ComingSoon";
import NotFound from "./pages/NotFound";
import AuthLayout from "./layouts/AuthLayout";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

const upcomingPages = [
  ["/shop", "Shop Products"],
  ["/collections", "Collections"],
  ["/offers", "Offers"],
  ["/account", "My Account"],
  ["/wishlist", "My Wishlist"],
  ["/cart", "Shopping Cart"],
  ["/orders", "My Orders"],
  ["/returns", "Returns & Refunds"],
  ["/contact", "Contact Us"],
  ["/about", "About Maithili"],
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms & Conditions"],
];

export default function App() {
  return (
    <Routes>

      <Route element={<MainLayout />}>

        <Route
          index
          element={<Home />}
        />

        {upcomingPages.map(([path, title]) => (

          <Route
            key={path}
            path={path}
            element={
              <ComingSoon title={title} />
            }
          />

        ))}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Route>

      {import.meta.env.DEV && (
        <>

          <Route
            path="/admin"
            element={<AdminDashboard />}
          />

          <Route
            path="/seller"
            element={<SellerDashboard />}
          />

          <Route element={<AuthLayout />}>
            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/register"
              element={<Register />}
            />

            <Route
              path="/verify-email"
              element={<VerifyEmail />}
            />

            <Route
              path="/forgot-password"
              element={<ForgotPassword />}
            />

            <Route
              path="/reset-password"
              element={<ResetPassword />}
            />
          </Route>

                  </>
                )}

              </Routes>
  );
}