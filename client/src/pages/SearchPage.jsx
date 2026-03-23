import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function SearchPage() {
  const { token } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    try {
      const data = await api.get(`/search?q=${encodeURIComponent(query)}`, token);
      setResults(data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "700px" }}>
      <h1 style={{ marginBottom: "1.5rem" }}>Search</h1>

      <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem" }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products, users..."
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn-primary">Search</button>
      </form>

      {results && (
        <>
          {results.products?.length > 0 && (
            <div style={{ marginBottom: "2rem" }}>
              <h2 style={{ marginBottom: "0.75rem" }}>Products</h2>
              {results.products.map((p) => (
                <Link key={p.id} to={`/products/${p.id}`} style={{ color: "inherit" }}>
                  <div className="card" style={{ marginBottom: "0.5rem", display: "flex", justifyContent: "space-between" }}>
                    <span>{p.name}</span>
                    <span style={{ color: "var(--primary)", fontWeight: "bold" }}>${p.price.toFixed(2)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {results.users?.length > 0 && (
            <div>
              <h2 style={{ marginBottom: "0.75rem" }}>Users</h2>
              {results.users.map((u) => (
                <div key={u.id} className="card" style={{ marginBottom: "0.5rem" }}>
                  <span>{u.name}</span>
                </div>
              ))}
            </div>
          )}

          {(!results.products?.length && !results.users?.length) && (
            <p style={{ color: "var(--text-muted)" }}>No results found.</p>
          )}
        </>
      )}
    </div>
  );
}
