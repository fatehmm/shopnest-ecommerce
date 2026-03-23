import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function ProfilePage() {
  const { user, token } = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "", address: user?.address || "" });
  const [transfer, setTransfer] = useState({ recipient_id: "", amount: "" });
  const [message, setMessage] = useState("");

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put("/users/profile", form, token);
      setMessage("Profile updated!");
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      await api.post("/users/transfer-credit", transfer, token);
      setMessage("Transfer successful!");
      setTransfer({ recipient_id: "", amount: "" });
    } catch (err) {
      setMessage(err.message);
    }
  };

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="container" style={{ maxWidth: "600px" }}>
      <h1 style={{ marginBottom: "1.5rem" }}>Profile</h1>

      {message && <div className="card" style={{ marginBottom: "1rem", background: "#f0fdf4", color: "var(--success)" }}>{message}</div>}

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>{user?.email}</p>
        <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>Role: {user?.role}</p>
        <p style={{ fontWeight: "bold", marginTop: "0.5rem" }}>Credit Balance: ${user?.credit_balance?.toFixed(2) || "0.00"}</p>
      </div>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h3 style={{ marginBottom: "1rem" }}>Edit Profile</h3>
        <form onSubmit={handleUpdate}>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Name</label>
            <input value={form.name} onChange={update("name")} />
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Phone</label>
            <input value={form.phone} onChange={update("phone")} />
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Address</label>
            <textarea rows={2} value={form.address} onChange={update("address")} />
          </div>
          <button type="submit" className="btn-primary">Save Changes</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: "1rem" }}>Transfer Credit</h3>
        <form onSubmit={handleTransfer}>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Recipient User ID</label>
            <input type="number" value={transfer.recipient_id} onChange={(e) => setTransfer({ ...transfer, recipient_id: e.target.value })} required />
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Amount ($)</label>
            <input type="number" step="0.01" min="0.01" value={transfer.amount} onChange={(e) => setTransfer({ ...transfer, amount: e.target.value })} required />
          </div>
          <button type="submit" className="btn-primary">Transfer</button>
        </form>
      </div>
    </div>
  );
}
