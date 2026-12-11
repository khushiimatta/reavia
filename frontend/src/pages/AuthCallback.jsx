import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function AuthCallback() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    const sessionId = location.hash.split("session_id=")[1]?.split("&")[0];
    if (!sessionId) {
      navigate("/auth", { replace: true });
      return;
    }
    api.get(`/auth/google/session?session_id=${sessionId}`)
      .then((r) => {
        setUser(r.data);
        navigate(r.data.role === "admin" ? "/admin" : "/account", { replace: true, state: { user: r.data } });
      })
      .catch(() => navigate("/auth", { replace: true }));
  }, [location.hash, navigate, setUser]);

  return (
    <div data-testid="auth-callback" className="grid min-h-screen place-items-center bg-[#FAF8F5]">
      <p className="font-serif-body text-xl text-stone-600">Signing you in…</p>
    </div>
  );
}
