import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";

export default function HomePage() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api.get("/products?limit=8&sort=created_at&order=desc").then((data) => {
      setFeatured(data.products || []);
    }).catch(() => {});
  }, []);

  return (
    <div className="container">
      <div style={{ textAlign: "center", padding: "3rem 0" }}>
        <h1 style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>Welcome to ShopNest</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "1.125rem", maxWidth: "600px", margin: "0 auto" }}>
          Discover premium products from trusted sellers. Shop smarter, live better.
        </p>
        <Link to="/products">
          <button className="btn-primary" style={{ marginTop: "1.5rem", padding: "0.75rem 2rem", fontSize: "1rem" }}>
            Browse Products
          </button>
        </Link>
      </div>

      <h2 style={{ marginBottom: "1rem" }}>Featured Products</h2>
      <div className="grid grid-cols-4">
        {featured.map((p) => (
          <Link key={p.id} to={`/products/${p.id}`} style={{ color: "inherit" }}>
            <div className="card" style={{ transition: "box-shadow 0.2s" }}>
              <div style={{ background: "#f1f5f9", height: "160px", borderRadius: "4px", marginBottom: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                {p.image_url ? <img src={p.image_url} alt={p.name} style={{ maxHeight: "100%", maxWidth: "100%" }} /> : "No image"}
              </div>
              <h3 style={{ fontSize: "0.95rem", marginBottom: "0.25rem" }}>{p.name}</h3>
              <p style={{ color: "var(--primary)", fontWeight: "bold" }}>${p.price.toFixed(2)}</p>
              <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{p.category}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
