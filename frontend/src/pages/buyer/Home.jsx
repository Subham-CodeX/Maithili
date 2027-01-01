import { Link } from "react-router-dom";

import { motion } from "framer-motion";

import {
  ArrowRight,
  Sparkles,
  Store,
  ShieldCheck,
  Gem,
} from "lucide-react";

const collections = [
  {
    name: "Banarasi",
    slug: "banarasi",
    description: "Royal zari craftsmanship",
    bengali: "বেনারসি",
    background: "#650F28",
  },
  {
    name: "Tant",
    slug: "tant",
    description: "Timeless Bengali tradition",
    bengali: "তাঁত",
    background: "#A66A45",
  },
  {
    name: "Jamdani",
    slug: "jamdani",
    description: "Intricate woven elegance",
    bengali: "জামদানি",
    background: "#53634D",
  },
  {
    name: "Silk",
    slug: "silk",
    description: "Grace in every thread",
    bengali: "সিল্ক",
    background: "#7D425C",
  },
];

const brandValues = [
  {
    icon: Gem,
    title: "Timeless Craftsmanship",
    description:
      "Celebrating traditional Indian artistry.",
  },
  {
    icon: Store,
    title: "Independent Sellers",
    description:
      "A marketplace built for fashion businesses.",
  },
  {
    icon: ShieldCheck,
    title: "Trust & Transparency",
    description:
      "Designed for a reliable shopping experience.",
  },
];

export default function Home() {
  return (
    <>

      <section className="relative overflow-hidden bg-primary text-ivory">

        <div className="absolute inset-3 border border-gold/30 pointer-events-none" />

        <div className="site-container relative grid min-h-[550px] items-center gap-10 py-20 lg:grid-cols-2">

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >

            <div className="mb-6 flex items-center gap-2 text-xs tracking-[0.25em] text-gold">

              <Sparkles size={15} />

              THE HERITAGE COLLECTION

            </div>

            <h1 className="font-display text-5xl leading-tight sm:text-6xl lg:text-7xl">

              Timeless

              <span className="block text-gold">
                Elegance.
              </span>

            </h1>

            <p className="mt-6 max-w-lg text-sm leading-8 text-ivory/80 sm:text-base">

              Discover the beauty of Indian traditions,
              exquisite sarees and graceful craftsmanship.
              Celebrate every occasion with Maithili.

            </p>

            <div className="mt-8 flex flex-wrap gap-4">

              <Link
                to="/shop"
                className="btn-gold"
              >
                Explore Collection

                <ArrowRight size={17} />
              </Link>

              <Link
                to="/about"
                className="inline-flex items-center rounded-md border border-gold/60 px-6 py-3 text-sm text-gold hover:bg-gold/10"
              >
                Our Story
              </Link>

            </div>

          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="flex flex-col items-center justify-center"
          >

            <img
              src="/maithili-logo.svg"
              alt="Maithili decorative brand motif"
              className="w-full max-w-[380px]"
            />

            <p className="mt-4 font-bengali text-5xl font-semibold text-gold">

              মৈথিলী

            </p>

            <p className="mt-3 text-xs tracking-[0.35em] text-ivory/70">

              TRADITION WOVEN IN ELEGANCE

            </p>

          </motion.div>

        </div>

      </section>


      <section className="site-container py-20">

        <div className="mb-10 text-center">

          <p className="section-label">
            Discover Your Style
          </p>

          <h2 className="section-title mt-3">
            Shop by Collection
          </h2>

          <div className="mx-auto mt-4 h-px w-20 bg-gold" />

          <p className="mt-5 text-sm text-muted">

            Every weave tells a beautiful story.

          </p>

        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">

          {collections.map((collection) => (

            <motion.div
              key={collection.slug}
              whileHover={{ y: -5 }}
              transition={{ duration: 0.2 }}
            >

              <Link
                to={`/shop?category=${collection.slug}`}
                className="group block overflow-hidden rounded-xl border border-gold/20 bg-white"
              >

                <div
                  style={{
                    backgroundColor:
                      collection.background,
                  }}
                  className="relative flex aspect-[3/4] flex-col items-center justify-center overflow-hidden text-gold"
                >

                  <div className="absolute inset-3 border border-gold/40" />

                  <Gem
                    size={48}
                    strokeWidth={0.8}
                  />

                  <span className="mt-6 font-bengali text-2xl sm:text-3xl">

                    {collection.bengali}

                  </span>

                </div>

                <div className="p-4 text-center">

                  <h3 className="font-display text-xl font-semibold text-primary">

                    {collection.name}

                  </h3>

                  <p className="mt-2 text-xs leading-5 text-muted">

                    {collection.description}

                  </p>

                  <span className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-primary">

                    Explore

                    <ArrowRight size={13} />

                  </span>

                </div>

              </Link>

            </motion.div>

          ))}

        </div>

      </section>


      <section className="border-y border-gold/20 bg-cream">

        <div className="site-container grid gap-10 py-12 md:grid-cols-3">

          {brandValues.map((item) => {

            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="text-center"
              >

                <Icon
                  size={32}
                  strokeWidth={1.4}
                  className="mx-auto text-primary"
                />

                <h3 className="mt-4 font-display text-xl text-primary">

                  {item.title}

                </h3>

                <p className="mt-2 text-xs leading-6 text-muted">

                  {item.description}

                </p>

              </div>
            );

          })}

        </div>

      </section>


      <section className="site-container py-20">

        <div className="rounded-xl bg-primary px-6 py-14 text-center text-ivory sm:px-12">

          <Store
            size={36}
            strokeWidth={1.3}
            className="mx-auto text-gold"
          />

          <p className="mt-5 text-xs tracking-[0.25em] text-gold">

            GROW WITH MAITHILI

          </p>

          <h2 className="mt-4 font-display text-3xl md:text-4xl">

            Bring Your Business to Maithili

          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-ivory/75">

            Join our fashion marketplace and connect
            your beautiful creations with customers.

          </p>

          <Link
            to="/seller"
            className="btn-gold mt-7"
          >

            Become a Seller

            <ArrowRight size={16} />

          </Link>

        </div>

      </section>

    </>
  );
}