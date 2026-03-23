import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [importUrl, setImportUrl] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    api.get("/admin/stats", token).then(setStats).catch(() => {});
    api.get("/admin/users", token).then(setUsers).catch(() => {});
  }, [token]);

  const handleImport = async (e) => {
    e.preventDefault();
    try {
      const result = await api.post("/admin/import-products", { source_url: importUrl }, token);
      setMessage(`Imported ${result.total} products`);
      setImportUrl("");
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role }, token);
      api.get("/admin/users", token).then(setUsers);
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: "1.5rem" }}>Admin Dashboard</h1>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {["overview", "users", "import"].map((t) => (
          <button key={t} className={tab === t ? "btn-primary" : "btn-secondary"} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {message && <div className="card" style={{ marginBottom: "1rem", background: "#f0fdf4" }}>{message}</div>}

      {tab === "overview" && stats && (
        <div className="grid grid-cols-4">
          <div className="card"><h3 style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Users</h3><p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{stats.users}</p></div>
          <div className="card"><h3 style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Orders</h3><p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{stats.orders}</p></div>
          <div className="card"><h3 style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Revenue</h3><p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>${stats.revenue?.toFixed(2)}</p></div>
          <div className="card"><h3 style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Products</h3><p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{stats.products}</p></div>
        </div>
      )}

      {tab === "users" && (
        <div className="card">
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid var(--border)" }}>
                <th style={{ padding: "0.5rem", textAlign: "left" }}>ID</th>
                <th style={{ padding: "0.5rem", textAlign: "left" }}>Name</th>
                <th style={{ padding: "0.5rem", textAlign: "left" }}>Email</th>
                <th style={{ padding: "0.5rem", textAlign: "left" }}>Role</th>
                <th style={{ padding: "0.5rem", textAlign: "left" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.5rem" }}>{u.id}</td>
                  <td style={{ padding: "0.5rem" }}>{u.name}</td>
                  <td style={{ padding: "0.5rem" }}>{u.email}</td>
                  <td style={{ padding: "0.5rem" }}>
                    <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} style={{ width: "auto" }}>
                      <option value="customer">Customer</option>
                      <option value="seller">Seller</option>
                      <option value="support">Support</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td style={{ padding: "0.5rem" }}>
                    <a href={`/api/users/profile/${u.id}`} target="_blank" rel="noopener" style={{ fontSize: "0.875rem" }}>View</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "import" && (
        <div className="card">
          <h3 style={{ marginBottom: "1rem" }}>Import Products from URL</h3>
          <form onSubmit={handleImport}>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>JSON Source URL</label>
              <input type="url" value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder="https://api.example.com/products.json" required />
            </div>
            <button type="submit" className="btn-primary">Import Products</button>
          </form>
        </div>
      )}
    </div>
  );
}
