import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogOut, Package, Heart, Bookmark, Palette, ShoppingBag } from "lucide-react";
import { api, inr } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useShop } from "../context/ShopContext";
import { useColourTheme, SHADES, UNDERTONES } from "../context/ThemeContext";
import { Reveal } from "../components/motion/Reveal";

export default function WardrobePage() {
  const { user, logout } = useAuth();
  const { wishlist, productsById, addToCart } = useShop();
  const { sel } = useColourTheme();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "looks";
  const [orders, setOrders] = useState([]);
  const [outfits, setOutfits] = useState([]);

  useEffect(() => {
    if (user === false) navigate("/auth", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!user) return;
    api.get("/orders").then((r) => setOrders(r.data)).catch(() => {});
    api.get("/outfits").then((r) => setOutfits(r.data)).catch(() => {});
  }, [user]);

  if (!user) return null;

  const tabs = [
    { key: "looks", label: "Saved Looks", icon: Bookmark },
    { key: "wishlist", label: "Wishlist", icon: Heart },
    { key: "orders", label: "Orders", icon: Package },
    { key: "colour", label: "Colour", icon: Palette },
  ];

  const doLogout = async () => { await logout(); navigate("/", { replace: true }); };
  const shade = SHADES.find((s) => s.key === sel.shade);
  const tone = UNDERTONES.find((u) => u.key === sel.undertone);

  return (
    <div data-testid="wardrobe-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">My Wardrobe</p>
          <h1 className="mt-2 font-serif-display text-3xl font-normal tracking-tight sm:text-4xl">
            {user.name ? `${user.name.split(" ")[0]}'s wardrobe` : "My wardrobe"}
          </h1>
          <p className="mt-2 text-sm font-light text-stone-500">{user.email}{user.role === "admin" && " · admin"}</p>
        </div>
        <div className="flex gap-3">
          {user.role === "admin" && (
            <Link to="/admin" data-testid="admin-panel-link" className="border border-[#121212] px-5 py-3 text-[11px] uppercase tracking-[0.2em]">Admin panel</Link>
          )}
          <button onClick={doLogout} data-testid="logout-button" className="flex items-center gap-2 border border-[#E7E2D9] px-5 py-3 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A265]">
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-2 border-b cv-border pb-px" data-testid="wardrobe-tabs">
        {tabs.map((t) => (
          <button key={t.key} data-testid={`wardrobe-tab-${t.key}`} onClick={() => setParams({ tab: t.key })}
            className={`flex items-center gap-2 border-b-2 px-5 py-3 text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 ${
              tab === t.key ? "border-[#121212] text-stone-950" : "border-transparent text-stone-400 hover:text-stone-700"}`}>
            <t.icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tab === "looks" && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="saved-looks">
            {outfits.length === 0 && (
              <p className="col-span-full border cv-border px-8 py-16 text-center font-serif-body text-xl cv-surface">
                No saved looks yet — build one in the <Link to="/outfit-studio" className="cv-accent-text underline">Outfit Studio</Link>.
              </p>
            )}
            {outfits.map((o) => (
              <div key={o.outfit_id} data-testid={`saved-look-${o.outfit_id}`} className="cv-surface cv-border border p-5">
                <p className="font-serif-body text-xl">{o.name}</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {o.items.slice(0, 4).map((item, i) => (<img key={i} src={item.image} alt={item.name} className="aspect-square w-full object-cover" />))}
                </div>
                <p className="mt-3 text-xs font-light text-stone-500">{o.items.map((i) => i.name).join(" · ")}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "wishlist" && (
          <div data-testid="wishlist-grid" className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {wishlist.length === 0 && (
              <p className="col-span-full border cv-border px-8 py-16 text-center font-serif-body text-xl cv-surface">
                Your wishlist is empty — tap the heart on any piece you love.
              </p>
            )}
            {wishlist.map((pid) => {
              const p = productsById[pid];
              if (!p) return null;
              return (
                <div key={pid} className="group">
                  <Link to={`/product/${pid}`} data-testid={`wishlist-item-${pid}`} className="block">
                    <div className="aspect-[3/4] overflow-hidden bg-[#F4F0EA]">
                      <img src={p.images?.[0]} alt={p.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <p className="mt-3 font-serif-body text-lg leading-tight">{p.name}</p>
                    <p className="mt-1 text-sm">{inr(p.price)}</p>
                  </Link>
                  <button onClick={() => { addToCart({ product_id: pid, size: "S", color: p.colors?.[0]?.name || "Default", qty: 1 }); }}
                    data-testid={`wishlist-add-${pid}`}
                    className="mt-2 flex items-center gap-2 border border-[#121212] px-4 py-2 text-[10px] uppercase tracking-[0.16em] hover:bg-[#121212] hover:text-[#FAF8F5]">
                    <ShoppingBag size={12} /> Quick add (S)
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-5" data-testid="orders-list">
            {orders.length === 0 && (
              <Reveal>
                <div className="border cv-border px-8 py-16 text-center cv-surface">
                  <p className="font-serif-body text-xl">No orders yet</p>
                  <Link to="/shop" className="link-underline mt-3 inline-block text-[11px] uppercase tracking-[0.2em] text-stone-600">Start with the edit</Link>
                </div>
              </Reveal>
            )}
            {orders.map((o) => (
              <div key={o.order_id} data-testid={`order-row-${o.order_id}`} className="cv-surface cv-border border p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{o.order_id}</p>
                    <p className="text-xs text-stone-500">{new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="cv-accent-bg px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-white">{o.status}</span>
                    <span className="text-sm text-stone-600">{o.payment_method.toUpperCase()} · {o.payment_status}</span>
                    <span className="text-sm font-medium">{inr(o.total)}</span>
                  </div>
                </div>
                <div className="mt-4 flex gap-3 overflow-x-auto">
                  {o.items.map((item) => (item.image && <img key={`${item.product_id}-${item.size}`} src={item.image} alt={item.name} className="h-16 w-12 shrink-0 object-cover" />))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "colour" && (
          <Reveal>
            <div className="cv-surface cv-border max-w-lg border p-8" data-testid="colour-pref-card">
              <p className="font-serif-body text-2xl">Your colour theme</p>
              {shade && tone ? (
                <div className="mt-5">
                  <div className="flex items-center gap-4">
                    <span className="h-14 w-14 rounded-full border cv-border" style={{ background: shade.hex }} />
                    <span className="h-14 w-14 rounded-full border cv-border" style={{ background: tone.hex }} />
                  </div>
                  <p className="mt-4 text-sm text-stone-600">{shade.label} skin · {tone.label} undertone</p>
                  <p className="mt-1 text-xs font-light text-stone-400">This theme is live across the site right now.</p>
                </div>
              ) : (
                <p className="mt-4 text-sm font-light text-stone-500">You haven't set a colour theme yet.</p>
              )}
              <Link to="/colour-studio" data-testid="edit-colour-link"
                className="mt-6 inline-block bg-[#121212] px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-[#FAF8F5] cv-accent-bg">
                {shade && tone ? "Change my theme" : "Open Colour Studio"}
              </Link>
            </div>
          </Reveal>
        )}
      </div>
    </div>
  );
}
