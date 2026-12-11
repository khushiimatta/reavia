import { createContext, useContext, useEffect, useMemo, useState } from "react";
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
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem(WISH_KEY)) || []; } catch { return []; }
  });
  const [products, setProducts] = useState([]);

  useEffect(() => { api.get("/products?limit=100").then((r) => setProducts(r.data)).catch(() => {}); }, []);
  useEffect(() => { api.get(`/cart/${cartId}`).then((r) => setCartItems(r.data.items || [])).catch(() => {}); }, [cartId]);
  useEffect(() => {
    if (user) api.get("/wishlist").then((r) => setWishlist(r.data.product_ids || [])).catch(() => {});
  }, [user]);

  const persist = (items) => {
    setCartItems(items);
    api.put(`/cart/${cartId}`, items).catch(() => {});
  };
  const keyOf = (i) => `${i.product_id}|${i.size}|${i.color}`;

  const addToCart = (item) => {
    const existing = cartItems.find((i) => keyOf(i) === keyOf(item));
    const next = existing
      ? cartItems.map((i) => (keyOf(i) === keyOf(item) ? { ...i, qty: Math.min(10, i.qty + item.qty) } : i))
      : [...cartItems, item];
    persist(next);
  };
  const updateQty = (target, qty) =>
    persist(qty <= 0 ? cartItems.filter((i) => i !== target) : cartItems.map((i) => (i === target ? { ...i, qty } : i)));
  const removeFromCart = (target) => persist(cartItems.filter((i) => i !== target));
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
    <ShopCtx.Provider value={{ cartId, cartItems, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartSubtotal, wishlist, toggleWishlist, products, productsById }}>
      {children}
    </ShopCtx.Provider>
  );
}

export const useShop = () => useContext(ShopCtx);
