import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import { useApp } from "./state.jsx";
import { Admin, Cart, Checkout, Home, Login, MyOrders, ProductDetail, Products, Register, Track } from "./pages.jsx";

function Nav() {
  const { user, logout, cart } = useApp();
  const link = ({ isActive }) => "px-2 py-1 " + (isActive ? "border-b-2 border-brand text-white" : "text-white/80 hover:text-white");
  return (
    <header className="bg-navy">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <Link to="/" className="mr-4 text-xl font-extrabold tracking-tight text-white">RARO<span className="text-brand"> CARGO</span></Link>
        <NavLink to="/products" className={link}>Products</NavLink>
        <NavLink to="/track" className={link}>Track shipment</NavLink>
        {user && !user.is_staff && <NavLink to="/orders" className={link}>My orders</NavLink>}
        {user?.is_staff && <NavLink to="/admin-dashboard" className={link}>Dashboard</NavLink>}
        <div className="ml-auto flex items-center gap-4">
          <NavLink
            to="/cart"
            className={({ isActive }) =>
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition " +
              (isActive ? "bg-brand text-white" : "bg-white text-navy hover:bg-brand hover:text-white")
            }
          >
            <span aria-hidden="true">🛒</span>
            Shopping Cart
            <span className="rounded-full bg-navy px-2 py-0.5 text-xs text-white">
              {cart.reduce((s, i) => s + i.quantity, 0)}
            </span>
          </NavLink>
          {user ? (<><span className="text-sm text-white/80">{user.first_name || user.username}</span><button onClick={logout} className="text-sm text-brand hover:underline">Log out</button></>)
            : (<><NavLink to="/login" className={link}>Log in</NavLink><Link to="/register" className="btn py-1">Sign up</Link></>)}
        </div>
      </nav>
    </header>
  );
}

const Guard = ({ staff, children }) => {
  const { user, ready } = useApp();
  if (!ready) return <p className="p-8">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (staff && !user.is_staff) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Guard><Checkout /></Guard>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/orders" element={<Guard><MyOrders /></Guard>} />
          <Route path="/track" element={<Track />} />
          <Route path="/track/:tid" element={<Track />} />
          <Route path="/admin-dashboard" element={<Guard staff><Admin /></Guard>} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer className="bg-navy py-5 text-center text-sm text-white/70">© RARO CARGO — university project demo</footer>
    </div>
  );
}
