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

        </>
      )}

    </Routes>
  );
}