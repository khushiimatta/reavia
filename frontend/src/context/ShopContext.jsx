import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

const CART_KEY = "reavia_cart_id";
const WISH_KEY = "reavia_wishlist";

function getCartId() {
  let id = localStorage.getItem(CART_KEY);
  if (!id) {
    id = `cart_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(CART_KEY, id);
  }
  return id;
}

const ShopCtx = createContext(null);

export function ShopProvider({ children }) {
  const { user } = useAuth();
  const cartId = useMemo(getCartId, []);
  const [cartItems, setCartItems] = useState([]);
  const cartItemsRef = useRef([]);
  const cartRevisionRef = useRef(0);
  const cartSaveQueueRef = useRef(Promise.resolve());
  const pendingCartSavesRef = useRef(0);
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem(WISH_KEY)) || []; } catch { return []; }
  });
  const [products, setProducts] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartSaving, setCartSaving] = useState(false);
  const [cartError, setCartError] = useState("");

  useEffect(() => { api.get("/products?limit=100").then((r) => setProducts(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    let active = true;
    setCartLoading(true);
    const loadRevision = cartRevisionRef.current;
    api.get(`/cart/${cartId}`)
      .then((r) => {
        if (active && loadRevision === cartRevisionRef.current) {
          const items = r.data.items || [];
          cartItemsRef.current = items;
          setCartItems(items);
          setCartError("");
        }
      })
      .catch(() => { if (active) setCartError("We couldn't load your saved bag. Please retry."); })
      .finally(() => { if (active) setCartLoading(false); });
    return () => { active = false; };
  }, [cartId]);
  useEffect(() => {
    if (user) api.get("/wishlist").then((r) => setWishlist(r.data.product_ids || [])).catch(() => {});
  }, [user]);

  const persist = (items) => {
    cartItemsRef.current = items;
    setCartItems(items);
    const revision = ++cartRevisionRef.current;
    pendingCartSavesRef.current += 1;
    setCartSaving(true);
    setCartError("");

    const save = cartSaveQueueRef.current.catch(() => {}).then(async () => {
      await api.put(`/cart/${cartId}`, items);
      if (revision === cartRevisionRef.current) setCartError("");
      return true;
    }).catch(() => {
      if (revision === cartRevisionRef.current) setCartError("Your bag couldn't be saved. Please retry your change.");
      return false;
    }).finally(() => {
      pendingCartSavesRef.current = Math.max(0, pendingCartSavesRef.current - 1);
      if (pendingCartSavesRef.current === 0) setCartSaving(false);
    });

    cartSaveQueueRef.current = save;
    return save;
  };
  const keyOf = (i) => `${i.product_id}|${i.size}|${i.color}`;

  const addToCart = (item) => {
    const current = cartItemsRef.current;
    const existing = current.find((i) => keyOf(i) === keyOf(item));
    const next = existing
      ? current.map((i) => (keyOf(i) === keyOf(item) ? { ...i, qty: Math.min(10, i.qty + item.qty) } : i))
      : [...current, item];
    return persist(next);
  };
  const updateQty = (target, qty) => {
    const current = cartItemsRef.current;
    return persist(qty <= 0 ? current.filter((i) => i !== target) : current.map((i) => (i === target ? { ...i, qty } : i)));
  };
  const removeFromCart = (target) => persist(cartItemsRef.current.filter((i) => i !== target));
  const clearCart = () => persist([]);

  const toggleWishlist = (productId) => {
    const next = wishlist.includes(productId) ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    setWishlist(next);
    localStorage.setItem(WISH_KEY, JSON.stringify(next));
    if (user) api.put("/wishlist", next).catch(() => {});
  };

  const productsById = useMemo(() => Object.fromEntries(products.map((p) => [p.product_id, p])), [products]);
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cartItems.reduce((s, i) => s + (productsById[i.product_id]?.price || 0) * i.qty, 0);

  return (
    <ShopCtx.Provider value={{ cartId, cartItems, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartSubtotal, wishlist, toggleWishlist, products, productsById, cartLoading, cartSaving, cartError, retryCart: () => {
        if (cartError.includes("couldn't be saved")) return persist(cartItemsRef.current);
        setCartError("");
        setCartLoading(true);
        api.get(`/cart/${cartId}`)
          .then((r) => {
            const items = r.data.items || [];
            cartItemsRef.current = items;
            setCartItems(items);
          })
          .catch(() => setCartError("We couldn't load your saved bag. Please retry."))
          .finally(() => setCartLoading(false));
      } }}>
      {children}
    </ShopCtx.Provider>
  );
}

export const useShop = () => useContext(ShopCtx);
