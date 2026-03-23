import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function OrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get("/orders", token).then(setOrders).catch(() => {});
  }, [token]);

  const statusColor = (s) => {
    const colors = { pending: "var(--accent)", processing: "var(--primary)", shipped: "#8b5cf6", delivered: "var(--success)", cancelled: "var(--danger)" };
    return colors[s] || "var(--text-muted)";
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: "1.5rem" }}>My Orders</h1>
      {orders.length === 0 ? (
        <p style={{ color: "var(--text-muted)" }}>No orders yet. <Link to="/products">Start shopping</Link></p>
      ) : (
        orders.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} style={{ color: "inherit" }}>
            <div className="card" style={{ marginBottom: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong>Order #{o.id}</strong>
                <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>{new Date(o.created_at).toLocaleDateString()}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontWeight: "bold" }}>${o.total.toFixed(2)}</p>
                <span style={{ color: statusColor(o.status), fontSize: "0.875rem", fontWeight: "500" }}>{o.status}</span>
              </div>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
