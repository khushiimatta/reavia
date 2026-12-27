import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { formatApiError } from "../lib/api";
import { Eyebrow } from "../components/motion/Reveal";
import { Logo } from "../components/layout/Logo";

export default function AuthPage() {
  const { login, register, loginWithGoogle, user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);

  if (user) {
    navigate(user.role === "admin" ? "/admin" : "/wardrobe", { replace: true });
    return null;
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = mode === "login" ? await login(form.email, form.password) : await register(form.name, form.email, form.password);
      toast.success(`Welcome${mode === "register" ? " to the house" : " back"}, ${u.name?.split(" ")[0] || "muse"}`);
      navigate(u.role === "admin" ? "/admin" : "/account", { replace: true });
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="auth-page" className="mx-auto grid max-w-7xl grid-cols-12 gap-10 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="col-span-12 lg:col-span-5">
        <Eyebrow>Members' Atelier</Eyebrow>
        <h1 className="mt-3 font-serif-display text-3xl font-normal tracking-tight sm:text-4xl">
          {mode === "login" ? "Welcome back, muse." : "Join the house of REAVIA."}
        </h1>
        <p className="mt-4 max-w-sm text-sm font-light leading-relaxed text-stone-600">
          Save looks in the Outfit Studio, track orders, keep a wishlist and review the pieces you wear.
        </p>
        <div className="mt-10 hidden border border-[#E7E2D9] bg-[#FAF7F2] p-8 lg:block">
          <Logo className="text-2xl" />
          <p className="mt-4 font-serif-body text-lg italic text-stone-600">“Tops that speak in silhouettes, not noise.”</p>
        </div>
      </div>
      <div className="col-span-12 lg:col-span-5 lg:col-start-8">
        <div className="border border-[#E7E2D9] bg-[#FAF7F2] p-8 sm:p-10">
          <div className="flex gap-2" data-testid="auth-mode-tabs">
            {["login", "register"].map((m) => (
              <button key={m} data-testid={`auth-tab-${m}`} onClick={() => setMode(m)}
                className={`flex-1 border py-3 text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 ${
                  mode === m ? "border-[#121212] bg-[#121212] text-[#FAF8F5]" : "border-[#E7E2D9]"
                }`}>
                {m === "login" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="mt-6 space-y-4" data-testid="auth-form">
            {mode === "register" && (
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                data-testid="auth-name-input" placeholder="Full name"
                className="w-full border border-[#E7E2D9] bg-white px-4 py-3.5 text-sm outline-none focus:border-[#C8A265]" />
            )}
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required
              data-testid="auth-email-input" placeholder="Email address"
              className="w-full border border-[#E7E2D9] bg-white px-4 py-3.5 text-sm outline-none focus:border-[#C8A265]" />
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8}
              data-testid="auth-password-input" placeholder={mode === "register" ? "Password (min 8 characters)" : "Password"}
              className="w-full border border-[#E7E2D9] bg-white px-4 py-3.5 text-sm outline-none focus:border-[#C8A265]" />
            <button type="submit" data-testid="auth-submit-button" disabled={busy}
              className="w-full bg-[#121212] py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 hover:bg-[#B38F52] disabled:opacity-50">
              {busy ? "One moment…" : mode === "login" ? "Sign in" : "Create my account"}
            </button>
          </form>
          <div className="my-6 flex items-center gap-4">
            <span className="h-px flex-1 bg-[#E7E2D9]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400">or</span>
            <span className="h-px flex-1 bg-[#E7E2D9]" />
          </div>
          <button onClick={loginWithGoogle} data-testid="google-login-button"
            className="w-full border border-[#121212] py-4 text-[11px] uppercase tracking-[0.22em] transition-colors duration-300 hover:bg-[#121212] hover:text-[#FAF8F5]">
            Continue with Google
          </button>
          <p className="mt-6 text-center text-xs font-light text-stone-500">
            Checking out as a guest? You can shop without an account — your bag travels with you.
          </p>
        </div>
      </div>
    </div>
  );
}
