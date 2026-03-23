import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") || "";

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    api.get(`/products?${params.toString()}`).then((data) => {
      setProducts(data.products || []);
    }).catch(() => {});
  }, [category]);

  const categories = ["electronics", "clothing", "food", "accessories", "fitness", "kitchen"];

  return (
    <div className="container">
      <h1 style={{ marginBottom: "1.5rem" }}>Products</h1>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        <button className={!category ? "btn-primary" : "btn-secondary"} onClick={() => setSearchParams({})}>All</button>
        {categories.map((c) => (
          <button key={c} className={category === c ? "btn-primary" : "btn-secondary"} onClick={() => setSearchParams({ category: c })}>
            {c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4">
        {products.map((p) => (
          <Link key={p.id} to={`/products/${p.id}`} style={{ color: "inherit" }}>
            <div className="card">
              <div style={{ background: "#f1f5f9", height: "140px", borderRadius: "4px", marginBottom: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                {p.image_url ? <img src={p.image_url} alt={p.name} style={{ maxHeight: "100%", maxWidth: "100%" }} /> : "No image"}
              </div>
              <h3 style={{ fontSize: "0.9rem", marginBottom: "0.25rem" }}>{p.name}</h3>
              <p style={{ color: "var(--primary)", fontWeight: "bold" }}>${p.price.toFixed(2)}</p>
              <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>In stock: {p.stock}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
