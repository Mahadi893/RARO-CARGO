import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ADMIN_URL, api, media, money } from "./api.js";
import { useApp } from "./state.jsx";

const Err = ({ msg }) => (msg ? <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p> : null);
const Field = ({ label, ...p }) => (<label className="block text-sm font-medium">{label}<input className="input mt-1 font-normal" {...p} /></label>);
const fmt = (d) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

function ProductCard({ p }) {
  const { addToCart } = useApp();
  const [added, setAdded] = useState(false);
  return (
    <div className="card flex flex-col overflow-hidden">
      <Link to={`/products/${p.id}`}><img src={media(p.image)} alt={p.name} className="aspect-[4/3] w-full bg-slate-100 object-cover" /></Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-xs text-navy/60">{p.category_name || "RARO CARGO product"}</span>
        <Link to={`/products/${p.id}`} className="font-semibold hover:text-brand">{p.name}</Link>
        <span className="font-bold text-brand">{money(p.price)}</span>
        <span className="text-xs text-navy/60">{p.stock > 0 ? `${p.stock} available` : "Currently unavailable"}</span>
        <button className="btn mt-auto w-full" disabled={!p.stock}
          onClick={() => { addToCart(p); setAdded(true); window.setTimeout(() => setAdded(false), 1600); }}>
          {p.stock ? (added ? "✓ Added to cart" : "🛒 Add to cart") : "Out of stock"}
        </button>
        {added && <Link to="/cart" className="text-center text-sm font-semibold text-brand underline">View shopping cart</Link>}
      </div>
    </div>
  );
}

export function TrackBox({ big }) {
  const [tid, setTid] = useState("");
  const nav = useNavigate();
  return (
    <form onSubmit={(e) => { e.preventDefault(); tid.trim() && nav("/track/" + tid.trim()); }} className="flex gap-2">
      <input className={"input " + (big ? "py-3 text-lg" : "")} placeholder="Enter tracking ID, e.g. RC1234567890" value={tid} onChange={(e) => setTid(e.target.value)} aria-label="Tracking ID" />
      <button className={"btn btn-navy " + (big ? "px-6" : "")}>Track</button>
    </form>
  );
}

export function Home() {
  const [items, setItems] = useState([]);
  useEffect(() => { api("/products/").then((d) => setItems(d.slice(0, 4))); }, []);
  return (
    <div className="space-y-14">
      <section className="-mx-4 -mt-8 bg-navy px-4 py-16 text-white">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">Shop today. Follow your parcel every step to your door.</h1>
          <p className="mt-4 max-w-xl text-white/80">Every RARO CARGO order ships with its own tracking ID. Paste it below to see where your parcel is right now.</p>
          <div className="mt-8 rounded-lg bg-white p-3"><TrackBox big /></div>
          <Link to="/products" className="btn mt-6">Browse products</Link>
        </div>
      </section>
      <section>
        <div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-bold">Latest products</h2><Link to="/products" className="text-brand hover:underline">See all products</Link></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>
      <section className="grid gap-5 sm:grid-cols-3">
        {[["Cash on delivery", "Pay in cash when your parcel arrives."], ["Live shipment history", "Each handover is recorded with location and time."], ["Fast order updates", "See your order move from Pending to Delivered."]].map(([t, d]) => (
          <div key={t} className="card border-l-4 border-l-brand p-5"><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-navy/70">{d}</p></div>))}
      </section>
    </div>
  );
}

export function Products() {
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  useEffect(() => { api("/categories/").then(setCats); }, []);
  useEffect(() => {
    const t = setTimeout(() => api(`/products/?search=${encodeURIComponent(q)}&category=${cat}`).then(setItems), 250);
    return () => clearTimeout(t);
  }, [q, cat]);
  return (
    <div>
      <h1 className="mb-4 text-3xl font-bold">Products</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input max-w-[200px]" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p>No products match your search. Try a different word or category.</p>}
    </div>
  );
}

export function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useApp();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => { api(`/products/${id}/`).then(setP).catch(() => setP(false)); }, [id]);
  if (p === false) return <p>Product not found.</p>;
  if (!p) return <p>Loading…</p>;
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <img src={media(p.image)} alt={p.name} className="w-full rounded-lg" />
      <div className="space-y-4">
        <span className="text-sm text-navy/60">{p.category_name}</span>
        <h1 className="text-3xl font-bold">{p.name}</h1>
        <p className="text-2xl font-bold text-brand">{money(p.price)}</p>
        <p className="text-navy/80">{p.description}</p>
        <p className="text-sm">{p.stock ? `${p.stock} in stock` : "Out of stock"}</p>
        {p.stock > 0 && (
          <div className="flex items-center gap-3">
            <input type="number" min="1" max={p.stock} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(p.stock, +e.target.value || 1)))} className="input w-20" aria-label="Quantity" />
            <button className="btn" onClick={() => { addToCart(p, qty); setAdded(true); }}>Add to cart</button>
            {added && <Link to="/cart" className="text-brand underline">View cart</Link>}
          </div>
        )}
      </div>
    </div>
  );
}

export function Cart() {
  const { cart, setQty, removeItem, total } = useApp();
  if (!cart.length) return <div><h1 className="text-3xl font-bold">Your cart is empty</h1><Link to="/products" className="btn mt-4">Browse products</Link></div>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-brand">Your selection</p>
          <h1 className="text-3xl font-bold">Shopping Cart</h1>
          <p className="mt-1 text-sm text-navy/60">{cart.reduce((sum, item) => sum + item.quantity, 0)} item(s) in your cart</p>
        </div>
        <Link to="/products" className="font-semibold text-brand hover:underline">← Continue shopping</Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card divide-y divide-navy/10 lg:col-span-2">
          {cart.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-4 p-4">
              <img src={media(i.image)} alt={i.name} className="h-20 w-24 rounded-lg bg-slate-100 object-cover" />
              <div className="min-w-[140px] flex-1"><p className="font-semibold">{i.name}</p>
                <p className="text-sm text-navy/60">{money(i.price)} each</p>
                <button onClick={() => removeItem(i.id)} className="mt-2 text-sm font-medium text-red-600 hover:underline">Remove</button>
              </div>
              <div className="flex items-center gap-2">
                <button className="h-9 w-9 rounded border border-navy/20 font-bold hover:bg-navy/5" onClick={() => setQty(i.id, i.quantity - 1)} aria-label={`Decrease ${i.name} quantity`}>−</button>
                <span className="min-w-8 text-center font-semibold">{i.quantity}</span>
                <button className="h-9 w-9 rounded border border-navy/20 font-bold hover:bg-navy/5 disabled:opacity-40" onClick={() => setQty(i.id, i.quantity + 1)} disabled={i.quantity >= i.stock} aria-label={`Increase ${i.name} quantity`}>+</button>
              </div>
              <p className="w-24 text-right font-bold">{money(i.price * i.quantity)}</p>
            </div>))}
        </div>
        <aside className="card h-fit p-5"><h2 className="text-lg font-bold">Order Summary</h2>
          <div className="mt-4 flex justify-between text-sm"><span>Subtotal</span><span>{money(total)}</span></div>
          <div className="mt-2 flex justify-between text-sm text-navy/60"><span>Delivery</span><span>Calculated at checkout</span></div>
          <div className="mt-4 flex justify-between border-t border-navy/10 pt-4 text-lg font-bold"><span>Total</span><span>{money(total)}</span></div>
          <Link to="/checkout" className="btn mt-5 block w-full text-center">Proceed to Checkout →</Link>
          <p className="mt-3 text-center text-xs text-navy/60">Cash on Delivery available</p>
        </aside>
      </div>
    </div>
  );
}

export function Checkout() {
  const { user, cart, total, clearCart } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ full_name: user.first_name || "", phone: user.phone || "", address: user.address || "", city: "Dhaka", payment_method: "COD" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (!cart.length) return <p>Your cart is empty. <Link to="/products" className="text-brand underline">Browse products</Link></p>;
  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await api("/orders/", { method: "POST", body: { ...f, items: cart.map((i) => ({ product: i.id, quantity: i.quantity })) } });
      clearCart();
      if (r.payment_url) window.location.href = r.payment_url; else nav("/orders?placed=" + r.order.number);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-8 md:grid-cols-5">
      <form onSubmit={submit} className="space-y-4 md:col-span-3">
        <h1 className="text-3xl font-bold">Checkout</h1>
        <Field label="Full name" value={f.full_name} onChange={set("full_name")} required />
        <Field label="Phone" value={f.phone} onChange={set("phone")} required />
        <Field label="Delivery address" value={f.address} onChange={set("address")} required />
        <Field label="City" value={f.city} onChange={set("city")} required />
        <fieldset className="space-y-2"><legend className="text-sm font-medium">Payment method</legend>
          <label className="card flex gap-2 p-3"><input type="radio" checked={f.payment_method === "COD"} onChange={() => setF({ ...f, payment_method: "COD" })} /> Cash on Delivery</label>
          <label className="card flex gap-2 p-3"><input type="radio" checked={f.payment_method === "ONLINE"} onChange={() => setF({ ...f, payment_method: "ONLINE" })} /> Online payment (SSLCommerz sandbox — needs credentials)</label>
        </fieldset>
        <Err msg={err} />
        <button className="btn" disabled={busy}>{busy ? "Placing order…" : "Place order"}</button>
      </form>
      <aside className="card h-fit p-5 md:col-span-2"><h2 className="mb-3 font-bold">Order summary</h2>
        {cart.map((i) => <p key={i.id} className="flex justify-between text-sm"><span>{i.name} × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></p>)}
        <p className="mt-3 flex justify-between border-t border-navy/10 pt-3 text-lg font-bold"><span>Total</span><span>{money(total)}</span></p>
      </aside>
    </div>
  );
}

export function Login() {
  const { login } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ username: "", password: "" });
  const [err, setErr] = useState("");
  return (
    <form className="mx-auto max-w-sm space-y-4" onSubmit={async (e) => { e.preventDefault(); try { const u = await login(f.username.trim(), f.password); nav(u.is_staff ? "/admin-dashboard" : "/"); } catch (x) { setErr(x.message); } }}>
      <h1 className="text-3xl font-bold">Log in</h1>
      <Field label="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required />
      <Field label="Password" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
      <Err msg={err} /><button className="btn w-full">Log in</button>
      <p className="text-sm">New here? <Link to="/register" className="text-brand underline">Create an account</Link></p>
    </form>
  );
}

export function Register() {
  const { login } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ first_name: "", username: "", email: "", phone: "", address: "", password: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="mx-auto max-w-sm space-y-4" onSubmit={async (e) => { e.preventDefault(); try { await api("/auth/register/", { method: "POST", body: f }); await login(f.username, f.password); nav("/"); } catch (x) { setErr(x.message); } }}>
      <h1 className="text-3xl font-bold">Create account</h1>
      <Field label="Full name" value={f.first_name} onChange={set("first_name")} required />
      <Field label="Username" value={f.username} onChange={set("username")} required />
      <Field label="Email" type="email" value={f.email} onChange={set("email")} required />
      <Field label="Phone" value={f.phone} onChange={set("phone")} />
      <Field label="Address" value={f.address} onChange={set("address")} />
      <Field label="Password (6+ characters)" type="password" value={f.password} onChange={set("password")} required minLength={6} />
      <Err msg={err} /><button className="btn w-full">Create account</button>
    </form>
  );
}

const STATUS_STYLE = { Pending: "bg-gray-200", Confirmed: "bg-blue-100", Processing: "bg-blue-100", Shipped: "bg-orange-100", Delivered: "bg-green-100", Cancelled: "bg-red-100" };
const Badge = ({ s }) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[s] || "bg-gray-200"}`}>{s}</span>;

export function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [sp] = useSearchParams();
  useEffect(() => { api("/orders/").then(setOrders); }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">My orders</h1>
      {sp.get("placed") && <p className="rounded bg-green-50 px-3 py-2 text-green-800">Order {sp.get("placed")} placed. Pay the courier on delivery.</p>}
      {sp.get("payment") && <p className="rounded bg-navy/5 px-3 py-2">Online payment {sp.get("payment")}.</p>}
      {orders && !orders.length && <p>You have no orders yet. <Link to="/products" className="text-brand underline">Start shopping</Link></p>}
      {orders?.map((o) => (
        <div key={o.id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><b>{o.number}</b><Badge s={o.status} /><span className="text-sm">{fmt(o.created_at)}</span><b>{money(o.total)}</b></div>
          <p className="mt-2 text-sm text-navy/70">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
          <p className="mt-1 text-sm">Payment: {o.payment_method === "COD" ? "Cash on Delivery" : "Online"} ({o.payment_status})</p>
          {o.shipment && <Link className="mt-2 inline-block text-sm text-brand underline" to={`/track/${o.shipment.tracking_id}`}>Track {o.shipment.tracking_id}</Link>}
        </div>))}
    </div>
  );
}

export function Timeline({ s }) {
  const steps = ["Shipment Created", "Picked Up", "In Transit", "Out for Delivery", "Delivered"];
  const at = steps.indexOf(s.status);
  return (
    <div className="space-y-6">
      <ol className="flex">{steps.map((st, i) => (
        <li key={st} className="flex-1 text-center text-xs">
          <div className={`mx-auto mb-1 h-4 w-4 rounded-full ${i <= at ? "bg-brand" : "bg-navy/20"}`} />{st}</li>))}</ol>
      <div><h3 className="mb-2 font-bold">Shipment history</h3>
        <ul className="space-y-3 border-l-2 border-brand pl-4">{[...s.events].reverse().map((e, i) => (
          <li key={i}><p className="font-semibold">{e.status} <span className="font-normal text-navy/60">— {e.location}</span></p><p className="text-sm text-navy/60">{fmt(e.created_at)}{e.note && ` · ${e.note}`}</p></li>))}</ul></div>
    </div>
  );
}

export function Track() {
  const { tid } = useParams();
  const [s, setS] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    setS(null); setErr("");
    if (tid) api(`/track/${encodeURIComponent(tid)}/`).then(setS).catch((e) => setErr(e.message));
  }, [tid]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Track shipment</h1>
      <TrackBox />
      <Err msg={err} />
      {s && (
        <div className="card space-y-5 p-5">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-navy/60">Tracking number</dt><dd className="font-bold">{s.tracking_id}</dd></div>
            <div><dt className="text-navy/60">Order number</dt><dd className="font-bold">{s.order_number}</dd></div>
            <div><dt className="text-navy/60">Status</dt><dd className="font-bold text-brand">{s.status}</dd></div>
            <div><dt className="text-navy/60">Current location</dt><dd className="font-bold">{s.current_location}</dd></div>
            <div><dt className="text-navy/60">Estimated delivery</dt><dd className="font-bold">{s.estimated_delivery || "Not set yet"}</dd></div>
          </dl>
          <Timeline s={s} />
        </div>)}
    </div>
  );
}

const SHIP = ["Shipment Created", "Picked Up", "In Transit", "Out for Delivery", "Delivered"];
const ORDER = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];

function ShipForm({ o, onDone }) {
  const [f, setF] = useState({ status: o.shipment.status, location: o.shipment.current_location, note: "", estimated_delivery: o.shipment.estimated_delivery || "" });
  const [msg, setMsg] = useState("");
  return (
    <form className="mt-3 grid gap-2 sm:grid-cols-5" onSubmit={async (e) => { e.preventDefault(); try { await api(`/admin/shipments/${o.shipment.tracking_id}/`, { method: "POST", body: f }); setMsg("Saved"); onDone(); } catch (x) { setMsg(x.message); } }}>
      <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Shipment status">{SHIP.map((s) => <option key={s}>{s}</option>)}</select>
      <input className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="Location" aria-label="Location" />
      <input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Note (optional)" aria-label="Note" />
      <input type="date" className="input" value={f.estimated_delivery} onChange={(e) => setF({ ...f, estimated_delivery: e.target.value })} aria-label="Estimated delivery" />
      <button className="btn btn-navy">Update shipment</button>{msg && <p className="text-sm sm:col-span-5">{msg}</p>}
    </form>
  );
}

export function Admin() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [tab, setTab] = useState("orders");
  const [open, setOpen] = useState(null);
  const load = () => { api("/admin/stats/").then(setStats); api("/orders/?all=1").then(setOrders); api("/admin/customers/").then(setCustomers); };
  useEffect(load, []);
  const setStatus = async (id, status) => { await api(`/admin/orders/${id}/status/`, { method: "POST", body: { status } }); load(); };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">Admin dashboard</h1>
        <a className="btn btn-navy" href={ADMIN_URL} target="_blank" rel="noreferrer">Manage products and categories</a></div>
      {stats && <div className="grid grid-cols-2 gap-4 md:grid-cols-6">{[["Orders", stats.orders], ["Pending", stats.pending], ["Revenue", money(stats.revenue)], ["Customers", stats.customers], ["Products", stats.products], ["Low stock", stats.low_stock]].map(([k, v]) => (
        <div key={k} className="card border-t-4 border-t-brand p-4"><p className="text-sm text-navy/60">{k}</p><p className="text-2xl font-bold">{v}</p></div>))}</div>}
      <div className="flex gap-2">{["orders", "customers"].map((t) => <button key={t} onClick={() => setTab(t)} className={"rounded-md px-4 py-2 font-semibold capitalize " + (tab === t ? "bg-navy text-white" : "bg-navy/10")}>{t}</button>)}</div>
      {tab === "orders" ? (
        <div className="space-y-3">{orders.map((o) => (
          <div key={o.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-4"><b>{o.number}</b><span>{o.customer}</span><span className="text-sm">{o.payment_method} · {o.payment_status}</span><b>{money(o.total)}</b>
              <select className="input ml-auto w-auto" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} aria-label={`Status of ${o.number}`}>{ORDER.map((s) => <option key={s}>{s}</option>)}</select>
              <button className="text-sm text-brand underline" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? "Hide shipment" : "Shipment"}</button></div>
            <p className="mt-1 text-sm text-navy/60">{o.address}, {o.city} · {o.phone} · {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
            {open === o.id && <ShipForm o={o} onDone={load} />}
          </div>))}{!orders.length && <p>No orders yet.</p>}</div>
      ) : (
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-navy/5"><tr><th className="p-3">Name</th><th>Username</th><th>Email</th><th>Phone</th><th>Orders</th></tr></thead>
          <tbody>{customers.map((c) => <tr key={c.id} className="border-t border-navy/10"><td className="p-3">{c.first_name}</td><td>{c.username}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.order_count}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
