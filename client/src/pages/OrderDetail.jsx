import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function OrderDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get(`/orders/${id}`, token).then(setOrder).catch(() => {});
  }, [id, token]);

  const handleCancel = async () => {
    try {
      await api.patch(`/orders/${id}/cancel`, {}, token);
      setMessage("Order cancelled");
      api.get(`/orders/${id}`, token).then(setOrder);
    } catch (err) {
      setMessage(err.message);
    }
  };

  if (!order) return <div className="container">Loading...</div>;

  return (
    <div className="container" style={{ maxWidth: "700px" }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <h1>Order #{order.id}</h1>
          <span style={{ fontWeight: "500", fontSize: "0.875rem" }}>{order.status}</span>
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <p><strong>Date:</strong> {new Date(order.created_at).toLocaleDateString()}</p>
          {order.tracking_number && <p><strong>Tracking:</strong> {order.tracking_number}</p>}
          {order.coupon_code && <p><strong>Coupon:</strong> {order.coupon_code} (-${order.discount.toFixed(2)})</p>}
          {order.shipping_address && <p><strong>Ship to:</strong> {order.shipping_address}</p>}
          {order.notes && <p><strong>Notes:</strong> {order.notes}</p>}
        </div>

        <h3 style={{ marginBottom: "0.75rem" }}>Items</h3>
        {order.items?.map((item) => (
          <div key={item.id} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px solid var(--border)" }}>
            <div>
              <span>{item.product_name}</span>
              <span style={{ color: "var(--text-muted)", marginLeft: "0.5rem" }}>x{item.quantity}</span>
            </div>
            <span>${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}

        <div style={{ display: "flex", justifyContent: "space-between", padding: "1rem 0", fontWeight: "bold", fontSize: "1.125rem" }}>
          <span>Total</span>
          <span>${order.total.toFixed(2)}</span>
        </div>

        {order.status === "pending" && (
          <button className="btn-danger" onClick={handleCancel} style={{ marginTop: "0.5rem" }}>Cancel Order</button>
        )}

        {message && <p style={{ marginTop: "0.5rem", color: "var(--success)" }}>{message}</p>}
      </div>
    </div>
  );
}
