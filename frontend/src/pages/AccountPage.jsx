import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogOut, Package, Heart, Bookmark } from "lucide-react";
import { api, inr } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useShop } from "../context/ShopContext";
import { SectionHeading, Reveal } from "../components/motion/Reveal";

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { wishlist, productsById } = useShop();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "orders";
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
    { key: "orders", label: "Orders", icon: Package },
    { key: "wishlist", label: "Wishlist", icon: Heart },
    { key: "looks", label: "Saved Looks", icon: Bookmark },
  ];

  const doLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div data-testid="account-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-stone-500">Members' Atelier</p>
          <h1 className="mt-2 font-serif-display text-3xl font-normal tracking-tight sm:text-4xl">
            {user.name ? `Hello, ${user.name.split(" ")[0]}.` : "Your atelier"}
          </h1>
          <p className="mt-2 text-sm font-light text-stone-500">{user.email}{user.role === "admin" && " · admin"}</p>
        </div>
        <div className="flex gap-3">
          {user.role === "admin" && (
            <Link to="/admin" data-testid="admin-panel-link" className="border border-[#121212] px-5 py-3 text-[11px] uppercase tracking-[0.2em]">
              Admin panel
            </Link>
          )}
          <button onClick={doLogout} data-testid="logout-button"
            className="flex items-center gap-2 border border-[#E7E2D9] px-5 py-3 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A265]">
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-2 border-b border-[#E7E2D9] pb-px" data-testid="account-tabs">
        {tabs.map((t) => (
          <button key={t.key} data-testid={`account-tab-${t.key}`} onClick={() => setParams({ tab: t.key })}
            className={`flex items-center gap-2 border-b-2 px-5 py-3 text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 ${
              tab === t.key ? "border-[#121212] text-stone-950" : "border-transparent text-stone-400 hover:text-stone-700"
            }`}>
            <t.icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tab === "orders" && (
          <div className="space-y-5" data-testid="orders-list">
            {orders.length === 0 && (
              <Reveal>
                <div className="border border-[#E7E2D9] px-8 py-16 text-center">
                  <p className="font-serif-body text-xl">No orders yet</p>
                  <Link to="/shop" className="link-underline mt-3 inline-block text-[11px] uppercase tracking-[0.2em] text-stone-600">Start with the edit</Link>
                </div>
              </Reveal>
            )}
            {orders.map((o) => (
              <div key={o.order_id} data-testid={`order-row-${o.order_id}`} className="border border-[#E7E2D9] bg-[#FAF7F2] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{o.order_id}</p>
                    <p className="text-xs text-stone-500">{new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="bg-[#F4EBE3] px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#44342D]">{o.status}</span>
                    <span className="text-sm text-stone-600">{o.payment_method.toUpperCase()} · {o.payment_status}</span>
                    <span className="text-sm font-medium">{inr(o.total)}</span>
                  </div>
                </div>
                <div className="mt-4 flex gap-3 overflow-x-auto">
                  {o.items.map((item) => (
                    item.image && <img key={`${item.product_id}-${item.size}`} src={item.image} alt={item.name} className="h-16 w-12 shrink-0 object-cover" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "wishlist" && (
          <div data-testid="wishlist-grid" className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {wishlist.length === 0 && (
              <p className="col-span-full border border-[#E7E2D9] px-8 py-16 text-center font-serif-body text-xl">
                Your wishlist is empty — tap the heart on any piece you love.
              </p>
            )}
            {wishlist.map((pid) => {
              const p = productsById[pid];
              if (!p) return null;
              return (
                <Link key={pid} to={`/product/${pid}`} data-testid={`wishlist-item-${pid}`} className="group block">
                  <div className="aspect-[3/4] overflow-hidden bg-[#F4F0EA]">
                    <img src={p.images?.[0]} alt={p.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <p className="mt-3 font-serif-body text-lg leading-tight">{p.name}</p>
                  <p className="mt-1 text-sm">{inr(p.price)}</p>
                </Link>
              );
            })}
          </div>
        )}

        {tab === "looks" && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="saved-looks">
            {outfits.length === 0 && (
              <p className="col-span-full border border-[#E7E2D9] px-8 py-16 text-center font-serif-body text-xl">
                No saved looks yet — build one in the <Link to="/outfit-studio" className="text-[#B38F52] underline">Outfit Studio</Link>.
              </p>
            )}
            {outfits.map((o) => (
              <div key={o.outfit_id} data-testid={`saved-look-${o.outfit_id}`} className="border border-[#E7E2D9] bg-[#FAF7F2] p-5">
                <p className="font-serif-body text-xl">{o.name}</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {o.items.slice(0, 4).map((item, i) => (
                    <img key={i} src={item.image} alt={item.name} className="aspect-square w-full object-cover" />
                  ))}
                </div>
                <p className="mt-3 text-xs font-light text-stone-500">
                  {o.items.map((i) => i.name).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
