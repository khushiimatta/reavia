import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, inr } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

const STATUSES = ["confirmed", "packed", "shipped", "delivered", "cancelled"];

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (user === false) {
      navigate("/auth", { replace: true });
      return;
    }
    if (!user) return;
    if (user.role !== "admin") {
      setDenied(true);
      return;
    }
    api.get("/admin/stats").then((r) => setStats(r.data)).catch(() => {});
    api.get("/admin/orders").then((r) => setOrders(r.data)).catch(() => setDenied(true));
  }, [user, navigate]);

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/admin/orders/${orderId}?status=${status}`);
      setOrders((os) => os.map((o) => (o.order_id === orderId ? { ...o, status } : o)));
      toast.success(`Order ${orderId} → ${status}`);
    } catch {
      toast.error("Could not update order");
    }
  };

  if (denied) {
    return (
      <div data-testid="admin-denied" className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
        <p className="font-serif-body text-3xl">This door is for the house only</p>
        <p className="mt-3 text-sm font-light text-stone-500">
          Sign in with the admin Google account ({`admin@reavia.in`}) to manage REAVIA.
        </p>
        <Link to="/" className="link-underline mt-6 inline-block text-[11px] uppercase tracking-[0.2em] text-stone-600">Back to the boutique</Link>
      </div>
    );
  }
  if (!user || user.role !== "admin") return null;

  return (
    <div data-testid="admin-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#B38F52]">House Control</p>
          <h1 className="mt-2 font-serif-display text-3xl font-normal tracking-tight sm:text-4xl">REAVIA Admin</h1>
          <p className="mt-2 text-sm font-light text-stone-500">Signed in as {user.email}</p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="admin-stats">
        {[
          { label: "Live products", value: stats?.products },
          { label: "Orders", value: stats?.orders },
          { label: "Customers", value: stats?.customers },
          { label: "Atelier list", value: stats?.subscribers },
        ].map((s) => (
          <div key={s.label} className="border border-[#E7E2D9] bg-[#FAF7F2] p-6">
            <p className="font-serif-display text-3xl">{s.value ?? "—"}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone-500">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-12" data-testid="admin-orders-section">
        <h2 className="font-serif-body text-2xl">Orders</h2>
        <div className="mt-5 overflow-x-auto border border-[#E7E2D9]">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-[#E7E2D9] bg-[#FAF7F2] text-left text-[10px] uppercase tracking-[0.18em] text-stone-500">
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Items</th>
                <th className="px-5 py-4">Total</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center font-serif-body text-lg text-stone-500">No orders yet</td></tr>
              )}
              {orders.map((o) => (
                <tr key={o.order_id} data-testid={`admin-order-${o.order_id}`} className="border-b border-[#EDE8DF]">
                  <td className="px-5 py-4">
                    <p className="font-medium">{o.order_id}</p>
                    <p className="text-xs text-stone-500">{new Date(o.created_at).toLocaleDateString("en-IN")}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p>{o.address?.full_name}</p>
                    <p className="text-xs text-stone-500">{o.email}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-stone-600">
                    {o.items.map((i) => `${i.name} (${i.size}) ×${i.qty}`).join(", ")}
                  </td>
                  <td className="px-5 py-4">{inr(o.total)}</td>
                  <td className="px-5 py-4 text-xs uppercase">{o.payment_method} · {o.payment_status}</td>
                  <td className="px-5 py-4">
                    <select value={o.status} data-testid={`status-select-${o.order_id}`} onChange={(e) => updateStatus(o.order_id, e.target.value)}
                      className="border border-[#E7E2D9] bg-white px-3 py-2 text-xs outline-none">
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-10 border border-[#EDE8DF] bg-[#FAF7F2] px-6 py-5 text-sm font-light leading-relaxed text-stone-600">
        Full catalogue, homepage, journal, discount and outfit-studio management arrives in Phase 4 — this build ships order management and live stats. Products are currently seeded; the product manager is next.
      </p>
    </div>
  );
}
