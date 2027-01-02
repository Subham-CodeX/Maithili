import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import AuthLayout from "./layouts/AuthLayout";
import AccountLayout from "./layouts/AccountLayout";

import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";
import RoleRoute from "./routes/RoleRoute";
import AccountRedirect from "./routes/AccountRedirect";

// Public pages

import Home from "./pages/buyer/Home";
import Shop from "./pages/buyer/Shop";
import ComingSoon from "./pages/ComingSoon";
import NotFound from "./pages/NotFound";
import UnauthorizedPage from "./pages/UnauthorizedPage";

// Authentication pages

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

// Dashboards

import BuyerDashboard from "./pages/buyer/BuyerDashboard";
import SellerDashboard from "./pages/seller/SellerDashboard";
import ProductManagement from "./pages/seller/ProductManagement";
import AdminDashboard from "./pages/admin/AdminDashboard";
import CategoryManagement from "./pages/admin/CategoryManagement";
import ProductModeration from "./pages/admin/ProductModeration";

// Account pages

import ProfilePage from "./pages/account/ProfilePage";
import SecurityPage from "./pages/account/SecurityPage";
import SessionsPage from "./pages/account/SessionsPage";

import "./styles/account.css";

const publicPages = [
  ["/collections", "Collections"],
  ["/offers", "Offers"],
  ["/contact", "Contact Us"],
  ["/about", "About Maithili"],
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms & Conditions"],
];

const buyerPages = [
  ["orders", "My Orders"],
  ["wishlist", "My Wishlist"],
  ["addresses", "Delivery Addresses"],
  ["cart", "Shopping Cart"],
  ["returns", "Returns & Refunds"],
];

const sellerPages = [
  ["store", "My Store"],
  ["orders", "Order Management"],
  ["earnings", "Earnings & Settlements"],
];

const adminPages = [
  ["users", "User Management"],
  ["sellers", "Seller Management"],
  ["orders", "Order Management"],
  ["analytics", "Platform Analytics"],
];

export default function App() {
  return (
    <Routes>

      <Route element={<MainLayout />}>

        <Route
          index
          element={<Home />}
        />

        <Route
          path="/shop"
          element={<Shop />}
        />

        {publicPages.map(([path, title]) => (
          <Route
            key={path}
            path={path}
            element={
              <ComingSoon title={title} />
            }
          />
        ))}

        <Route
          path="/unauthorized"
          element={<UnauthorizedPage />}
        />

        <Route
          path="*"
          element={<NotFound />}
        />

      </Route>

      <Route element={<AuthLayout />}>

        <Route element={<GuestRoute />}>

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          <Route
            path="/reset-password"
            element={<ResetPassword />}
          />

          <Route
            path="/verify-email"
            element={<VerifyEmail />}
          />

        </Route>

      </Route>


      <Route element={<ProtectedRoute />}>

        <Route
          path="/my-account"
          element={<AccountRedirect />}
        />


        <Route
          element={
            <RoleRoute
              allowedRoles={["buyer"]}
            />
          }
        >

          <Route
            path="/account"
            element={<AccountLayout />}
          >

            <Route
              index
              element={<BuyerDashboard />}
            />

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            <Route
              path="security"
              element={<SecurityPage />}
            />

            <Route
              path="sessions"
              element={<SessionsPage />}
            />

            {buyerPages.map(([path, title]) => (
              <Route
                key={path}
                path={path}
                element={
                  <ComingSoon title={title} />
                }
              />
            ))}

          </Route>

          <Route
            path="/wishlist"
            element={
              <Navigate
                to="/account/wishlist"
                replace
              />
            }
          />

          <Route
            path="/cart"
            element={
              <Navigate
                to="/account/cart"
                replace
              />
            }
          />

          <Route
            path="/orders"
            element={
              <Navigate
                to="/account/orders"
                replace
              />
            }
          />

          <Route
            path="/returns"
            element={
              <Navigate
                to="/account/returns"
                replace
              />
            }
          />

        </Route>

        <Route
          element={
            <RoleRoute
              allowedRoles={["seller"]}
            />
          }
        >

          <Route
            path="/seller"
            element={<AccountLayout />}
          >

            <Route
              index
              element={<SellerDashboard />}
            />

            <Route
              path="products"
              element={<ProductManagement />}
            />

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            <Route
              path="security"
              element={<SecurityPage />}
            />

            <Route
              path="sessions"
              element={<SessionsPage />}
            />

            {sellerPages.map(([path, title]) => (
              <Route
                key={path}
                path={path}
                element={
                  <ComingSoon title={title} />
                }
              />
            ))}

          </Route>

        </Route>

        <Route
          element={
            <RoleRoute
              allowedRoles={["admin"]}
            />
          }
        >

          <Route
            path="/admin"
            element={<AccountLayout />}
          >

            <Route
              index
              element={<AdminDashboard />}
            />

            <Route
              path="categories"
              element={<CategoryManagement />}
            />

            <Route
              path="products"
              element={<ProductModeration />}
            />

            <Route
              path="profile"
              element={<ProfilePage />}
            />

            <Route
              path="security"
              element={<SecurityPage />}
            />

            <Route
              path="sessions"
              element={<SessionsPage />}
            />

            {adminPages.map(([path, title]) => (
              <Route
                key={path}
                path={path}
                element={
                  <ComingSoon title={title} />
                }
              />
            ))}

          </Route>

        </Route>

      </Route>

    </Routes>
  );
}