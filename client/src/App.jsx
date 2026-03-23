import React from "react";
import { Routes, Route, Link, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProductsPage from "./pages/ProductsPage";
import ProductDetail from "./pages/ProductDetail";
import OrdersPage from "./pages/OrdersPage";
import OrderDetail from "./pages/OrderDetail";
import ProfilePage from "./pages/ProfilePage";
import AdminDashboard from "./pages/AdminDashboard";
import SearchPage from "./pages/SearchPage";

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div>
      <nav style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "0.75rem 0" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
            <Link to="/" style={{ fontSize: "1.25rem", fontWeight: "bold", color: "var(--primary)" }}>
              ShopNest
            </Link>
            <Link to="/products">Products</Link>
            <Link to="/search">Search</Link>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            {user ? (
              <>
                <Link to="/orders">Orders</Link>
                <Link to="/profile">Profile</Link>
                {(user.role === "admin" || user.role === "support") && (
                  <Link to="/admin">Admin</Link>
                )}
                <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>{user.name}</span>
                <button className="btn-secondary" onClick={logout} style={{ fontSize: "0.75rem", padding: "0.25rem 0.75rem" }}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Login</Link>
                <Link to="/register">Register</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main style={{ padding: "2rem 0" }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={["admin", "support"]}><AdminDashboard /></ProtectedRoute>} />
        </Routes>
      </main>

      <footer style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.875rem", borderTop: "1px solid var(--border)" }}>
        ShopNest &copy; 2024. All rights reserved.
      </footer>
    </div>
  );
}
