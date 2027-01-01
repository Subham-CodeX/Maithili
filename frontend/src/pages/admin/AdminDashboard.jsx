import { Link } from "react-router-dom";

import {
  Users,
  Store,
  Package,
  ShoppingCart,
  IndianRupee,
  BarChart3,
  ShieldCheck,
} from "lucide-react";

const statistics = [
  {
    label: "Total Buyers",
    icon: Users,
  },
  {
    label: "Total Sellers",
    icon: Store,
  },
  {
    label: "Total Products",
    icon: Package,
  },
  {
    label: "Total Orders",
    icon: ShoppingCart,
  },
  {
    label: "Platform Revenue",
    icon: IndianRupee,
  },
  {
    label: "Total Sales",
    icon: BarChart3,
  },
];

export default function AdminDashboard() {
  return (
    <div className="min-h-screen bg-ivory">

      <header className="bg-primary px-6 py-5 text-ivory">

        <div className="mx-auto flex max-w-7xl items-center justify-between">

          <div>
            <h1 className="font-display text-2xl text-gold">
              Maithili Admin
            </h1>

            <p className="mt-1 text-xs">
              Platform Management
            </p>
          </div>

          <Link
            to="/"
            className="text-sm text-gold"
          >
            Visit Website
          </Link>

        </div>

      </header>

      <main className="site-container py-10">

        <div className="mb-8 flex items-center gap-3 text-primary">

          <ShieldCheck size={30} />

          <h2 className="font-display text-3xl">
            Admin Dashboard
          </h2>

        </div>

        <div className="mb-8 rounded-lg border border-gold/30 bg-cream p-4 text-sm">

          Development preview. Admin authentication
          and live statistics will be implemented
          in subsequent stages.

        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {statistics.map((item) => {

            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-gold/20 bg-white p-6"
              >

                <Icon
                  size={25}
                  className="text-primary"
                />

                <p className="mt-5 text-sm text-muted">
                  {item.label}
                </p>

                <p className="mt-2 text-3xl font-semibold text-primary">
                  —
                </p>

                <p className="mt-2 text-xs text-muted">
                  Awaiting data integration
                </p>

              </div>
            );

          })}

        </div>

      </main>

    </div>
  );
}