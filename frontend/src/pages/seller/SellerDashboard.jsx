import { Link } from "react-router-dom";

import {
  Store,
  Package,
  ShoppingBag,
  IndianRupee,
  Boxes,
} from "lucide-react";

const statistics = [
  {
    label: "My Products",
    icon: Package,
  },
  {
    label: "Total Orders",
    icon: ShoppingBag,
  },
  {
    label: "Net Earnings",
    icon: IndianRupee,
  },
  {
    label: "Inventory",
    icon: Boxes,
  },
];

export default function SellerDashboard() {
  return (
    <div className="min-h-screen bg-ivory">

      <header className="bg-primary px-6 py-5 text-ivory">

        <div className="mx-auto flex max-w-7xl items-center justify-between">

          <div>

            <h1 className="font-display text-2xl text-gold">

              Maithili Seller

            </h1>

            <p className="mt-1 text-xs">

              Seller Management Portal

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

        <div className="flex items-center gap-3 text-primary">

          <Store size={30} />

          <h2 className="font-display text-3xl">

            Seller Dashboard

          </h2>

        </div>

        <p className="mt-4 text-sm text-muted">

          Manage your products, orders, inventory
          and business earnings.

        </p>

        <div className="my-8 rounded-lg border border-gold/30 bg-cream p-4 text-sm">

          Development preview. Seller registration,
          verification and store management will be
          implemented in Stage 3.

        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          {statistics.map((item) => {

            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-gold/20 bg-white p-6"
              >

                <Icon
                  size={26}
                  className="text-primary"
                />

                <p className="mt-5 text-sm text-muted">

                  {item.label}

                </p>

                <p className="mt-2 text-3xl font-semibold text-primary">

                  —

                </p>

              </div>
            );

          })}

        </div>

      </main>

    </div>
  );
}