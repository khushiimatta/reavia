import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, inr, formatApiError } from "../lib/api";
import { useShop } from "../context/ShopContext";
import { useAuth } from "../context/AuthContext";
import { SectionHeading } from "../components/motion/Reveal";
import { Banknote } from "lucide-react";

const EMPTY = { full_name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

export default function CheckoutPage() {
  const { cartId, cartItems, cartSubtotal, productsById, cartLoading, cartSaving, cartError, retryCart, clearCart } = useShop();
  const checkoutId = useRef(window.crypto?.randomUUID?.() || `reavia-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user?.email || "");
  const [address, setAddress] = useState(EMPTY);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [placing, setPlacing] = useState(false);

  const shipping = cartSubtotal - discount >= 2500 ? 0 : 99;
  const total = Math.max(0, cartSubtotal - discount + shipping);

  useEffect(() => {
    setDiscount(0);
    setCoupon("");
  }, [cartSubtotal]);

  const applyCoupon = async () => {
    try {
      const r = await api.post(`/coupons/validate?code=${encodeURIComponent(coupon)}&subtotal=${cartSubtotal}`);
      setDiscount(r.data.discount);
      toast.success(`${r.data.label} applied — you save ${inr(r.data.discount)}`);
    } catch (err) {
      setDiscount(0);
      toast.error(formatApiError(err, "Invalid coupon"));
    }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      toast.error("Your bag is empty");
      return;
    }
    setPlacing(true);
    try {
      const r = await api.post("/checkout", {
        cart_id: cartId,
        checkout_id: checkoutId.current,
        email,
        address,
        payment_method: "cod",
        coupon_code: coupon || null,
      });
      await clearCart();
      navigate(`/order/${r.data.order_id}`, { state: { order: r.data, guest_access_token: r.data.guest_access_token } });
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setPlacing(false);
    }
  };

  const field = (key, label, props = {}) => (
    <label className="block">
      <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500">{label}</span>
      <input
        value={address[key]}
        onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
        data-testid={`address-${key}`}
        required={key !== "line2"}
        className="mt-1.5 w-full border border-[#E7E2D9] bg-white px-4 py-3 text-sm outline-none focus:border-[#C8A265]"
        {...props}
      />
    </label>
  );

  if (cartLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-32 text-center text-stone-500">Loading your saved bag…</div>;
  }

  if (cartError) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
        <p className="font-serif-body text-2xl">We couldn't load your bag</p>
        <p className="mt-3 text-sm text-stone-500">{cartError}</p>
        <button onClick={retryCart} className="mt-6 border border-[#121212] px-6 py-3 text-[11px] uppercase tracking-[0.18em]">Retry</button>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div data-testid="checkout-empty" className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
        <p className="font-serif-body text-3xl">Nothing to check out yet</p>
        <Link to="/shop" className="link-underline mt-6 inline-block text-[11px] uppercase tracking-[0.22em] text-stone-700">Back to the edit</Link>
      </div>
    );
  }

  return (
    <div data-testid="checkout-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <SectionHeading eyebrow="Checkout" title="Almost yours" />
      <form onSubmit={placeOrder} className="mt-10 grid grid-cols-12 gap-10">
        <div className="col-span-12 space-y-8 lg:col-span-7">
          <div className="border border-[#E7E2D9] bg-[#FAF7F2] p-8">
            <p className="font-serif-body text-xl">Contact</p>
            <label className="mt-4 block">
              <span className="text-[10px] uppercase tracking-[0.18em] text-stone-500">Email for order updates</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="checkout-email"
                className="mt-1.5 w-full border border-[#E7E2D9] bg-white px-4 py-3 text-sm outline-none focus:border-[#C8A265]" />
            </label>
            {!user && <p className="mt-2 text-xs font-light text-stone-500">Guest checkout — <Link to="/auth" className="text-[#B38F52] underline">sign in</Link> to save addresses and track orders easily.</p>}
          </div>

          <div className="border border-[#E7E2D9] bg-[#FAF7F2] p-8">
            <p className="font-serif-body text-xl">Delivery address</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field("full_name", "Full name")}
              {field("phone", "Phone", { minLength: 10, maxLength: 15, inputMode: "tel" })}
              <div className="sm:col-span-2">{field("line1", "Address line 1")}</div>
              <div className="sm:col-span-2">{field("line2", "Address line 2 (optional)")}</div>
              {field("city", "City")}
              {field("state", "State")}
              {field("pincode", "Pincode", { minLength: 6, maxLength: 6, inputMode: "numeric", pattern: "[0-9]{6}" })}
            </div>
          </div>

          <div className="border border-[#E7E2D9] bg-[#FAF7F2] p-8">
            <p className="font-serif-body text-xl">Payment</p>
            <div className="mt-4 flex items-center gap-4 border border-[#121212] bg-white p-5" data-testid="payment-cod">
              <Banknote size={20} className="text-[#B38F52]" />
              <div>
                <p className="text-sm font-medium">Cash on Delivery</p>
                <p className="text-xs font-light text-stone-500">Pay when your pieces arrive · UPI, debit & credit cards and net banking arrive with our payment gateway shortly.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <div className="sticky top-32 border border-[#E7E2D9] bg-[#FAF7F2] p-8" data-testid="checkout-summary">
            <p className="font-serif-body text-xl">Your order</p>
            <div className="mt-5 max-h-56 space-y-4 overflow-y-auto pr-2">
              {cartItems.map((item) => {
                const p = productsById[item.product_id];
                if (!p) return null;
                return (
                  <div key={`${item.product_id}|${item.size}|${item.color}`} className="flex items-center gap-3">
                    <img src={p.images?.[0]} alt="" className="h-14 w-11 object-cover" />
                    <div className="flex-1">
                      <p className="text-sm leading-tight">{p.name}</p>
                      <p className="text-[10px] uppercase tracking-[0.14em] text-stone-500">{item.size} · {item.color} × {item.qty}</p>
                    </div>
                    <p className="text-sm">{inr(p.price * item.qty)}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex gap-2 border-t border-[#E7E2D9] pt-5">
              <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} data-testid="coupon-input"
                placeholder="Coupon code"
                className="w-full border border-[#E7E2D9] bg-white px-4 py-2.5 text-sm uppercase outline-none focus:border-[#C8A265]" />
              <button type="button" onClick={applyCoupon} data-testid="coupon-apply-button"
                className="shrink-0 border border-[#121212] px-5 text-[11px] uppercase tracking-[0.16em]">Apply</button>
            </div>
            <div className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-stone-600">Subtotal</span><span>{inr(cartSubtotal)}</span></div>
              {discount > 0 && <div className="flex justify-between text-[#B38F52]"><span>Coupon</span><span data-testid="coupon-discount">−{inr(discount)}</span></div>}
              <div className="flex justify-between"><span className="text-stone-600">Shipping</span><span>{shipping === 0 ? "Complimentary" : inr(shipping)}</span></div>
              <div className="flex justify-between border-t border-[#E7E2D9] pt-3 text-base font-medium">
                <span>Total</span><span data-testid="checkout-total">{inr(total)}</span>
              </div>
            </div>
            <button type="submit" data-testid="place-order-button" disabled={placing || cartSaving || cartItems.some((item) => !productsById[item.product_id])}
              className="mt-6 w-full bg-[#121212] py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 hover:bg-[#B38F52] disabled:opacity-50">
              {placing ? "Placing order…" : `Place order — ${inr(total)}`}
            </button>
            <p className="mt-3 text-center text-[10px] uppercase tracking-[0.14em] text-stone-400">Stock is verified live at checkout</p>
          </div>
        </div>
      </form>
    </div>
  );
}
