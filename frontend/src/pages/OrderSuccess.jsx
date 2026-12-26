import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import confetti from "canvas-confetti";
import { Check } from "lucide-react";
import { api, inr } from "../lib/api";

export default function OrderSuccess() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loadError, setLoadError] = useState("");
  const fired = useRef(false);

  useEffect(() => {
    const suppliedToken = location.state?.guest_access_token || location.state?.order?.guest_access_token;
    if (suppliedToken) sessionStorage.setItem(`reavia_order_token_${orderId}`, suppliedToken);
    if (!order) {
      const token = suppliedToken || sessionStorage.getItem(`reavia_order_token_${orderId}`);
      api.get(`/orders/${orderId}`, { params: token ? { access_token: token } : {} })
        .then((r) => { setOrder(r.data); setLoadError(""); })
        .catch(() => setLoadError("We couldn't retrieve this order in this browser session. Please sign in to your account or contact support with your order number."));
    }
  }, [order, orderId, location.state]);

  useEffect(() => {
    if (order && !fired.current) {
      fired.current = true;
      confetti({ particleCount: 140, spread: 80, origin: { y: 0.65 }, colors: ["#C8A265", "#EAE3D2", "#CDB3A6", "#121212"], disableForReducedMotion: true });
    }
  }, [order]);

  if (!order) {
    return (
      <div data-testid="order-loading" className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
        <p className="font-serif-body text-2xl text-stone-500">{loadError ? "We couldn't confirm this page" : "Confirming your order…"}</p>
        {loadError && <p className="mx-auto mt-4 max-w-md text-sm text-stone-500">{loadError}</p>}
        {loadError && <Link to="/shop" className="mt-6 inline-block underline">Return to the shop</Link>}
      </div>
    );
  }

  return (
    <div data-testid="order-success-page" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-28">
      <div className="grid h-16 w-16 place-items-center rounded-full border border-[#C8A265] text-[#B38F52]">
        <Check size={26} />
      </div>
      <p className="mt-8 text-xs uppercase tracking-[0.22em] text-[#B38F52]">Order confirmed</p>
      <h1 data-testid="order-confirmation-heading" className="mt-3 font-serif-display text-3xl font-normal tracking-tight sm:text-4xl">
        Your pieces are being wrapped.
      </h1>
      <p className="mt-4 max-w-md text-sm font-light leading-relaxed text-stone-600">
        Order <span data-testid="order-id" className="font-medium text-stone-800">{order.order_id}</span> is confirmed for Cash on Delivery.
        Order updates are associated with {order.email}. Pay {inr(order.total)} when it arrives.
      </p>

      <div className="mt-10 border border-[#E7E2D9] bg-[#FAF7F2] p-8" data-testid="order-summary-card">
        <p className="font-serif-body text-xl">Order summary</p>
        <div className="mt-5 space-y-4">
          {order.items.map((item) => (
            <div key={`${item.product_id}-${item.size}`} className="flex items-center gap-4">
              {item.image && <img src={item.image} alt="" className="h-16 w-12 object-cover" />}
              <div className="flex-1">
                <p className="text-sm">{item.name}</p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-stone-500">{item.size} · {item.color} × {item.qty}</p>
              </div>
              <p className="text-sm">{inr(item.price * item.qty)}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2 border-t border-[#E7E2D9] pt-4 text-sm">
          <div className="flex justify-between"><span className="text-stone-600">Subtotal</span><span>{inr(order.subtotal)}</span></div>
          {order.discount > 0 && <div className="flex justify-between text-[#B38F52]"><span>Discount</span><span>−{inr(order.discount)}</span></div>}
          <div className="flex justify-between"><span className="text-stone-600">Shipping</span><span>{order.shipping === 0 ? "Complimentary" : inr(order.shipping)}</span></div>
          <div className="flex justify-between border-t border-[#E7E2D9] pt-3 text-base font-medium">
            <span>Total (COD)</span><span data-testid="order-total">{inr(order.total)}</span>
          </div>
        </div>
        <p className="mt-4 text-xs font-light text-stone-500">
          Delivering to: {order.address.full_name}, {order.address.line1}, {order.address.city}, {order.address.state} — {order.address.pincode}
        </p>
      </div>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link to="/shop" data-testid="continue-shopping-link"
          className="bg-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] hover:bg-[#B38F52]">
          Continue shopping
        </Link>
        <Link to="/account" data-testid="track-order-link"
          className="border border-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] hover:bg-[#121212] hover:text-[#FAF8F5]">
          Track in my account
        </Link>
      </div>
    </div>
  );
}
