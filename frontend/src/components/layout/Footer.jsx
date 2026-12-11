import { Link } from "react-router-dom";
import { Instagram, MessageCircle } from "lucide-react";
import { Logo, Monogram } from "./Logo";

const SHOP_LINKS = [
  { to: "/shop?sort=newest", label: "New Arrivals" },
  { to: "/shop?category=Corset Tops", label: "Corset Tops" },
  { to: "/shop?category=Statement Tops", label: "Statement Tops" },
  { to: "/shop?category=Party Tops", label: "Party Tops" },
  { to: "/shop?category=Everyday Elevated Tops", label: "Everyday Elevated" },
  { to: "/shop?category=Occasion Wear", label: "Occasion Wear" },
];

const HOUSE_LINKS = [
  { to: "/story", label: "Our Story" },
  { to: "/journal", label: "REAVIA Journal" },
  { to: "/outfit-studio", label: "Outfit Studio" },
  { to: "/collections", label: "Collections" },
];

export function Footer() {
  return (
    <footer data-testid="site-footer" className="border-t border-[#E7E2D9] bg-[#121212] text-[#EAE3D2]">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5 text-[#FAF8F5]">
            <Monogram className="h-8 w-8" />
            <Logo className="text-xl" />
          </div>
          <p className="mt-5 max-w-xs text-sm font-light leading-relaxed text-stone-400">
            Modern silhouettes. Atelier craft. Statement tops designed in India, made for living artfully.
          </p>
          <a data-testid="instagram-link" href="https://instagram.com/reavia.in" target="_blank" rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#C8A265] hover:text-[#EAE3D2]">
            <Instagram size={14} /> @reavia.in
          </a>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">Shop</p>
          <ul className="mt-5 space-y-3">
            {SHOP_LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-sm text-stone-300 hover:text-[#C8A265]">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">The House</p>
          <ul className="mt-5 space-y-3">
            {HOUSE_LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-sm text-stone-300 hover:text-[#C8A265]">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">Support</p>
          <ul className="mt-5 space-y-3 text-sm text-stone-300">
            <li>
              <a data-testid="whatsapp-link" href="https://wa.me/919999999999" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[#C8A265]">
                <MessageCircle size={14} /> WhatsApp us
              </a>
            </li>
            <li>Free shipping over ₹2,500</li>
            <li>Cash on Delivery available</li>
            <li>7-day easy returns</li>
          </ul>
          <p className="mt-8 text-[10px] uppercase tracking-[0.22em] text-stone-500">UPI · Cards · Net Banking · COD</p>
        </div>
      </div>
      <div className="border-t border-stone-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-[11px] uppercase tracking-[0.2em] text-stone-500 sm:flex-row sm:px-6 lg:px-8">
          <span>© 2026 REAVIA · www.reavia.in</span>
          <span>Designed in India · Worn everywhere</span>
        </div>
      </div>
    </footer>
  );
}
