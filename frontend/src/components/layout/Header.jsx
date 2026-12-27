import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Heart, Menu, Palette, Search, ShoppingBag, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useShop } from "../../context/ShopContext";
import { Logo } from "./Logo";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/shop?sort=newest", label: "New Arrivals" },
  { to: "/shop", label: "Shop" },
  { to: "/collections", label: "Collections" },
  { to: "/outfit-studio", label: "Outfit Studio" },
  { to: "/colour-studio", label: "Colour Studio" },
  { to: "/story", label: "Our Story" },
  { to: "/journal", label: "Journal" },
];

export function Header() {
  const { cartCount, wishlist } = useShop();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");

  const submitSearch = (e) => {
    e.preventDefault();
    if (q.trim()) {
      navigate(`/shop?q=${encodeURIComponent(q.trim())}`);
      setSearchOpen(false);
      setQ("");
    }
  };

  return (
    <header data-testid="site-header" className="sticky top-0 z-50">
      <div className="overflow-hidden bg-[#121212] py-2">
        <div className="animate-marquee flex w-max whitespace-nowrap text-[10px] uppercase tracking-[0.25em] text-[#EAE3D2]">
          {[0, 1].map((n) => (
            <span key={n} className="pr-8">
              The Aurelia Edit is now live &nbsp;·&nbsp; Complimentary shipping across India over ₹2,500 &nbsp;·&nbsp; Cash on Delivery available &nbsp;·&nbsp; Welcome offer: REAVIA10 for 10% off &nbsp;·&nbsp;
            </span>
          ))}
        </div>
      </div>
      <div className="border-b border-[#E7E2D9] bg-[#FAF8F5]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <button data-testid="mobile-menu-button" aria-label="Open menu" className="lg:hidden" onClick={() => setMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <nav data-testid="primary-nav" className="hidden flex-1 items-center gap-6 xl:flex">
            {NAV.slice(0, 4).map((item) => (
              <NavLink key={item.label} to={item.to} data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                className="link-underline text-[11px] uppercase tracking-[0.2em] text-stone-700 hover:text-stone-950">
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Link to="/" className="flex items-center px-4" aria-label="REAVIA home">
            <Logo className="text-xl" />
          </Link>
          <div className="flex flex-1 items-center justify-end gap-5">
            <nav className="hidden items-center gap-6 xl:flex">
              {NAV.slice(4).map((item) => (
                <NavLink key={item.label} to={item.to} data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                  className={`link-underline text-[11px] uppercase tracking-[0.2em] ${item.label === "Outfit Studio" || item.label === "Colour Studio" ? "cv-accent-text" : "text-stone-700"} hover:text-stone-950`}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <button data-testid="search-toggle-button" aria-label="Search" onClick={() => setSearchOpen((v) => !v)} className="text-stone-700 hover:text-stone-950">
              <Search size={18} />
            </button>
            <Link to="/colour-studio" data-testid="colour-studio-link" aria-label="Colour Studio" className="hidden text-stone-700 hover:text-stone-950 sm:block">
              <Palette size={18} />
            </Link>
            <Link to="/wardrobe" data-testid="account-link" aria-label="My Wardrobe" className="hidden text-stone-700 hover:text-stone-950 sm:block">
              <User size={18} />
            </Link>
            <Link to="/wardrobe?tab=wishlist" data-testid="wishlist-link" aria-label="Wishlist" className="relative hidden text-stone-700 hover:text-stone-950 sm:block">
              <Heart size={18} />
              {wishlist.length > 0 && (
                <span data-testid="wishlist-count-badge" className="absolute -right-2 -top-2 grid h-4 w-4 place-items-center rounded-full cv-accent-bg text-[9px] font-semibold text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <Link to="/cart" data-testid="cart-link" aria-label="Shopping bag" className="relative text-stone-700 hover:text-stone-950">
              <ShoppingBag size={18} />
              {cartCount > 0 && (
                <span data-testid="cart-count-badge" className="absolute -right-2 -top-2 grid h-4 w-4 place-items-center rounded-full bg-[#121212] text-[9px] font-semibold text-[#FAF8F5]">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        {searchOpen && (
          <form onSubmit={submitSearch} className="border-t border-[#E7E2D9] px-4 py-3 sm:px-6 lg:px-8" data-testid="search-form">
            <div className="mx-auto flex max-w-7xl items-center gap-3">
              <Search size={16} className="text-stone-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                data-testid="search-input"
                placeholder="Search statement tops, corsets, colours…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400"
              />
            </div>
          </form>
        )}
      </div>
      {menuOpen && (
        <div data-testid="mobile-menu" className="fixed inset-0 z-[60] bg-[#FAF8F5] lg:hidden">
          <div className="flex items-center justify-between border-b border-[#E7E2D9] px-4 py-4">
            <Logo className="text-lg" />
            <button data-testid="mobile-menu-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
              <X size={22} />
            </button>
          </div>
          <nav className="flex flex-col gap-1 px-6 py-8">
            {NAV.map((item) => (
              <NavLink key={item.label} to={item.to} onClick={() => setMenuOpen(false)} data-testid={`mobile-nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                className="border-b border-[#EDE8DF] py-4 font-serif-body text-2xl">
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/colour-studio" onClick={() => setMenuOpen(false)} data-testid="mobile-nav-colour-studio" className="py-4 font-serif-body text-2xl cv-accent-text">
              Colour Studio
            </NavLink>
            <NavLink to="/wardrobe" onClick={() => setMenuOpen(false)} data-testid="mobile-nav-account" className="py-4 font-serif-body text-2xl">
              {user ? "My Wardrobe" : "Sign In"}
            </NavLink>
          </nav>
        </div>
      )}
    </header>
  );
}
