import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="container" style={{ maxWidth: "400px" }}>
      <div className="card">
        <h2 style={{ marginBottom: "1.5rem" }}>Create Account</h2>
        {error && <div style={{ background: "#fef2f2", color: "var(--danger)", padding: "0.75rem", borderRadius: "var(--radius)", marginBottom: "1rem", fontSize: "0.875rem" }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem", fontWeight: "500" }}>Full Name</label>
            <input type="text" value={form.name} onChange={update("name")} required />
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem", fontWeight: "500" }}>Email</label>
            <input type="email" value={form.email} onChange={update("email")} required />
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem", fontWeight: "500" }}>Password</label>
            <input type="password" value={form.password} onChange={update("password")} required minLength={6} />
          </div>
          <div style={{ marginBottom: "1.5rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem", fontWeight: "500" }}>Phone (optional)</label>
            <input type="tel" value={form.phone} onChange={update("phone")} />
          </div>
          <button type="submit" className="btn-primary" style={{ width: "100%" }}>Create Account</button>
        </form>
        <p style={{ marginTop: "1rem", fontSize: "0.875rem", textAlign: "center" }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
