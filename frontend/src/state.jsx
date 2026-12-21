import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const Ctx = createContext();
export const useApp = () => useContext(Ctx);

export function Providers({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("cart") || "[]"));

  useEffect(() => localStorage.setItem("cart", JSON.stringify(cart)), [cart]);
  useEffect(() => {
    if (!localStorage.getItem("token")) return setReady(true);
    api("/auth/me/").then(setUser).catch(() => localStorage.removeItem("token")).finally(() => setReady(true));
  }, []);

  const login = async (username, password) => {
    const t = await api("/auth/login/", { method: "POST", body: { username, password } }).catch(() => {
      throw new Error("Wrong username or password.");
    });
    localStorage.setItem("token", t.access);
    const u = await api("/auth/me/");
    setUser(u);
    return u;
  };
  const logout = () => { localStorage.removeItem("token"); setUser(null); };

  const addToCart = (p, qty = 1) => setCart((c) => {
    const found = c.find((i) => i.id === p.id);
    const next = Math.min((found?.quantity || 0) + qty, p.stock);
    return found ? c.map((i) => (i.id === p.id ? { ...i, quantity: next } : i)) : [...c, { id: p.id, name: p.name, price: p.price, image: p.image, stock: p.stock, quantity: Math.min(qty, p.stock) }];
  });
  const setQty = (id, q) => setCart((c) => c.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(q, i.stock)) } : i)));
  const removeItem = (id) => setCart((c) => c.filter((i) => i.id !== id));
  const clearCart = () => setCart([]);
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return <Ctx.Provider value={{ user, ready, login, logout, setUser, cart, addToCart, setQty, removeItem, clearCart, total }}>{children}</Ctx.Provider>;
}
