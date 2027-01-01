import { Link } from "react-router-dom";

const footerGroups = [
  {
    title: "Explore",
    links: [
      ["Home", "/"],
      ["Shop Sarees", "/shop"],
      ["Collections", "/collections"],
      ["Offers", "/offers"],
    ],
  },
  {
    title: "Customer Care",
    links: [
      ["My Account", "/account"],
      ["Track Order", "/orders"],
      ["Returns & Refunds", "/returns"],
      ["Contact Us", "/contact"],
    ],
  },
  {
    title: "Information",
    links: [
      ["About Maithili", "/about"],
      ["Become a Seller", "/seller"],
      ["Privacy Policy", "/privacy"],
      ["Terms & Conditions", "/terms"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-primary-dark text-ivory">

      <div className="site-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">

        <div>
          <h2 className="font-bengali text-4xl font-bold text-gold">
            মৈথিলী
          </h2>

          <p className="mt-1 text-xs tracking-[0.3em]">
            MAITHILI
          </p>

          <p className="mt-5 text-sm leading-7 text-ivory/70">
            Celebrating Indian heritage through
            timeless sarees, traditional craftsmanship
            and elegant fashion.
          </p>
        </div>

        {footerGroups.map((group) => (
          <div key={group.title}>

            <h3 className="mb-5 font-display text-lg text-gold">
              {group.title}
            </h3>

            <div className="space-y-3">

              {group.links.map(([label, path]) => (
                <Link
                  key={label}
                  to={path}
                  className="block text-sm text-ivory/70 hover:text-gold"
                >
                  {label}
                </Link>
              ))}

            </div>

          </div>
        ))}

      </div>

      <div className="border-t border-gold/20 py-5 text-center text-xs text-ivory/60">

        © {new Date().getFullYear()} Maithili.
        All rights reserved.

      </div>

    </footer>
  );
}