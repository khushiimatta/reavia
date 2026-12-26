import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { useShop } from "../context/ShopContext";
import { inr } from "../lib/api";
import { SectionHeading, Reveal } from "../components/motion/Reveal";

export default function CartPage() {
  const { cartItems, updateQty, removeFromCart, cartSubtotal, productsById, cartLoading, cartSaving, cartError, retryCart } = useShop();
  const navigate = useNavigate();
  const freeAbove = 2500;
  const progress = Math.min(100, (cartSubtotal / freeAbove) * 100);

  return (
    <div data-testid="cart-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <SectionHeading eyebrow="Your Bag" title="Pieces you've chosen" />
      {cartLoading ? (
        <div className="mt-12 border border-[#E7E2D9] px-8 py-20 text-center text-sm text-stone-500">Loading your bag…</div>
      ) : cartError ? (
        <div className="mt-12 border border-[#E7E2D9] px-8 py-16 text-center">
          <p className="text-sm text-stone-600">{cartError}</p>
          <button onClick={retryCart} className="mt-5 border border-[#121212] px-6 py-3 text-[11px] uppercase tracking-[0.18em]">Retry</button>
        </div>
      ) : cartItems.length === 0 ? (
        <Reveal>
          <div data-testid="cart-empty" className="mt-12 border border-[#E7E2D9] px-8 py-24 text-center">
            <p className="font-serif-body text-2xl">Your bag is empty — for now</p>
            <p className="mt-2 text-sm font-light text-stone-500">The atelier edit is waiting.</p>
            <Link to="/shop" data-testid="cart-shop-link"
              className="mt-8 inline-flex items-center gap-3 bg-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] hover:bg-[#B38F52]">
              Shop statement tops <ArrowRight size={14} />
            </Link>
          </div>
        </Reveal>
      ) : (
        <div className="mt-10 grid grid-cols-12 gap-10">
          <div className="col-span-12 space-y-6 lg:col-span-7">
            {cartItems.map((item) => {
              const p = productsById[item.product_id];
              if (!p) return (
                <div key={`missing-${item.product_id}-${item.size}-${item.color}`} className="flex items-center justify-between border border-amber-200 bg-amber-50 p-4 text-sm">
                  <span>This item is no longer available. Please remove it to continue.</span>
                  <button onClick={() => removeFromCart(item)} className="underline">Remove</button>
                </div>
              );
              return (
                <Reveal key={`${item.product_id}|${item.size}|${item.color}`}>
                  <div data-testid={`cart-item-${item.product_id}-${item.size}`} className="flex gap-5 border border-[#E7E2D9] bg-[#FAF7F2] p-4">
                    <Link to={`/product/${p.product_id}`} className="w-24 shrink-0 overflow-hidden bg-[#F4F0EA]">
                      <img src={p.images?.[0]} alt={p.name} className="aspect-[3/4] w-full object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between py-1">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-serif-body text-lg leading-tight">{p.name}</p>
                          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-stone-500">
                            Size {item.size} · {item.color}
                          </p>
                        </div>
                        <button data-testid={`remove-item-${item.product_id}-${item.size}`} aria-label="Remove item" onClick={() => removeFromCart(item)}
                          className="text-stone-400 hover:text-[#B38F52]">
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center border border-[#E7E2D9] bg-white">
                          <button data-testid={`qty-minus-${item.product_id}-${item.size}`} aria-label="Decrease" onClick={() => updateQty(item, item.qty - 1)} disabled={cartSaving} className="px-3 py-2 disabled:opacity-40"><Minus size={12} /></button>
                          <span className="w-8 text-center text-xs">{item.qty}</span>
                          <button data-testid={`qty-plus-${item.product_id}-${item.size}`} aria-label="Increase" onClick={() => updateQty(item, Math.min(10, item.qty + 1))} disabled={cartSaving || item.qty >= Math.min(10, p.sizes?.find((s) => s.size === item.size)?.stock ?? 10)} className="px-3 py-2 disabled:opacity-40"><Plus size={12} /></button>
                        </div>
                        <p className="text-sm font-medium">{inr(p.price * item.qty)}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <div className="col-span-12 lg:col-span-5">
            <div className="sticky top-32 border border-[#E7E2D9] bg-[#FAF7F2] p-8" data-testid="cart-summary">
              <p className="font-serif-body text-2xl">Summary</p>
              <div className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-stone-600">Subtotal</span><span data-testid="cart-subtotal">{inr(cartSubtotal)}</span></div>
                <div className="flex justify-between"><span className="text-stone-600">Shipping</span><span>{cartSubtotal >= freeAbove ? "Complimentary" : "Calculated at checkout"}</span></div>
              </div>
              <div className="mt-6">
                <div className="h-1 w-full bg-[#EDE8DF]">
                  <div className="h-1 bg-[#C8A265] transition-all duration-700" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-2 text-xs font-light text-stone-500">
                  {cartSubtotal >= freeAbove
                    ? "Complimentary shipping unlocked"
                    : `${inr(freeAbove - cartSubtotal)} away from complimentary shipping`}
                </p>
              </div>
              <div className="mt-6 flex justify-between border-t border-[#E7E2D9] pt-4">
                <span className="text-sm font-medium">Total</span>
                <span data-testid="cart-total" className="text-lg font-medium">{inr(cartSubtotal)}</span>
              </div>
              <button onClick={() => navigate("/checkout")} disabled={cartSaving || cartItems.some((item) => !productsById[item.product_id])} data-testid="checkout-button"
                className="mt-6 w-full bg-[#121212] py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 hover:bg-[#B38F52]">
                {cartSaving ? "Saving bag…" : "Proceed to checkout"}
              </button>
              <p className="mt-4 text-center text-[10px] uppercase tracking-[0.16em] text-stone-400">
                COD available · UPI & cards on secure gateway (coming soon)
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
