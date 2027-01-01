import { useState } from "react";

import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  Menu,
  X,
} from "lucide-react";

const navigation = [
  {
    label: "Home",
    path: "/",
  },
  {
    label: "Sarees",
    path: "/shop?category=sarees",
  },
  {
    label: "Collections",
    path: "/collections",
  },
  {
    label: "New Arrivals",
    path: "/shop?sort=newest",
  },
  {
    label: "Offers",
    path: "/offers",
  },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);

  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(
      `/shop?search=${encodeURIComponent(query)}`
    );

    setSearchOpen(false);

    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-ivory shadow-sm">

      <div className="bg-primary px-4 py-2 text-center text-[11px] tracking-wider text-ivory">
        Discover the elegance of Indian traditions
      </div>


      <div className="site-container flex h-20 items-center justify-between">

        <button
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="text-primary lg:hidden"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>


        <Link
          to="/"
          className="flex flex-col items-center"
        >
          <span className="font-bengali text-3xl font-bold text-primary">
            মৈথিলী
          </span>

          <span className="text-[10px] font-medium tracking-[0.35em] text-primary">
            MAITHILI
          </span>
        </Link>

        {/* Desktop Navigation */}

        <nav className="hidden items-center gap-7 lg:flex">

          {navigation.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              className="text-sm font-medium text-ink hover:text-primary"
            >
              {item.label}
            </NavLink>
          ))}

        </nav>


        <div className="flex items-center gap-3 text-primary sm:gap-5">

          <button
            type="button"
            aria-label="Search products"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}
          >
            <Search size={21} />
          </button>

          <Link
            to="/account"
            aria-label="My account"
            className="hidden sm:block"
          >
            <UserRound size={21} />
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="hidden sm:block"
          >
            <Heart size={21} />
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping cart"
          >
            <ShoppingBag size={21} />
          </Link>

        </div>

      </div>


      {searchOpen && (
        <form
          onSubmit={handleSearch}
          className="site-container flex gap-3 pb-4"
        >
          <input
            type="search"
            aria-label="Product search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search sarees, fabrics, collections..."
            className="w-full rounded-md border border-gold/40 bg-white px-4 py-3 text-sm"
          />

          <button className="btn-primary">
            Search
          </button>
        </form>
      )}


      {menuOpen && (
        <nav className="border-t border-gold/20 bg-ivory px-6 py-4 lg:hidden">

          {navigation.map((item) => (
            <Link
              key={item.label}
              to={item.path}
              onClick={() => setMenuOpen(false)}
              className="block border-b border-gold/10 py-3 text-sm text-primary"
            >
              {item.label}
            </Link>
          ))}

          <Link
            to="/account"
            onClick={() => setMenuOpen(false)}
            className="block py-3 text-sm text-primary"
          >
            My Account
          </Link>

          <Link
            to="/wishlist"
            onClick={() => setMenuOpen(false)}
            className="block py-3 text-sm text-primary"
          >
            Wishlist
          </Link>

          <Link
            to="/seller"
            onClick={() => setMenuOpen(false)}
            className="block py-3 text-sm text-primary"
          >
            Become a Seller
          </Link>

        </nav>
      )}

    </header>
  );
}