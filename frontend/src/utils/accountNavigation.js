import {
  LayoutDashboard,
  UserRound,
  ShieldCheck,
  MonitorSmartphone,
  ShoppingBag,
  Heart,
  MapPin,
  Store,
  Package,
  Wallet,
  Users,
  ChartNoAxesCombined,
  Layers,
} from "lucide-react";

import {
  getRoleRedirect,
} from "./authUtils";

const roleModules = {
  buyer: [
    {
      label: "My Orders",
      path: "orders",
      icon: ShoppingBag,
    },
    {
      label: "Wishlist",
      path: "wishlist",
      icon: Heart,
    },
    {
      label: "Addresses",
      path: "addresses",
      icon: MapPin,
    },
  ],

  seller: [
    {
      label: "My Store",
      path: "store",
      icon: Store,
    },
    {
      label: "Products",
      path: "products",
      icon: Package,
    },
    {
      label: "Orders",
      path: "orders",
      icon: ShoppingBag,
    },
    {
      label: "Earnings",
      path: "earnings",
      icon: Wallet,
    },
  ],

  admin: [
    {
      label: "Manage Users",
      path: "users",
      icon: Users,
    },

    {
      label: "Manage Sellers",
      path: "sellers",
      icon: Store,
    },

    {
      label: "Categories",
      path: "categories",
      icon: Layers,
    },

    {
      label: "Product Moderation",
      path: "products",
      icon: Package,
    },

    {
      label: "Manage Orders",
      path: "orders",
      icon: ShoppingBag,
    },

    {
      label: "Analytics",
      path: "analytics",
      icon: ChartNoAxesCombined,
    },
  ],
};

export const getAccountNavigation = (role) => {
  const base = getRoleRedirect(role);

  return [
    {
      label: "Overview",
      to: base,
      icon: LayoutDashboard,
      end: true,
    },

    ...(roleModules[role] || []).map(
      (module) => ({
        ...module,
        to: `${base}/${module.path}`,
      })
    ),

    {
      label: "My Profile",
      to: `${base}/profile`,
      icon: UserRound,
    },

    {
      label: "Security",
      to: `${base}/security`,
      icon: ShieldCheck,
    },

    {
      label: "Active Sessions",
      to: `${base}/sessions`,
      icon: MonitorSmartphone,
    },
  ];
};