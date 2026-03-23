import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function ProductDetail() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [review, setReview] = useState({ rating: 5, title: "", body: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get(`/products/${id}`, token).then(setProduct).catch(() => {});
  }, [id, token]);

  const handleOrder = async () => {
    try {
      await api.post("/orders", { items: [{ product_id: parseInt(id), quantity }] }, token);
      setMessage("Order placed successfully!");
      api.get(`/products/${id}`, token).then(setProduct);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/products/${id}/reviews`, review, token);
      setReview({ rating: 5, title: "", body: "" });
      api.get(`/products/${id}`, token).then(setProduct);
    } catch (err) {
      setMessage(err.message);
    }
  };

  if (!product) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
        <div style={{ background: "#f1f5f9", height: "400px", borderRadius: "var(--radius)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {product.image_url ? <img src={product.image_url} alt={product.name} style={{ maxHeight: "100%", maxWidth: "100%" }} /> : "No image"}
        </div>
        <div>
          <h1 style={{ marginBottom: "0.5rem" }}>{product.name}</h1>
          <p style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>{product.category} &middot; by {product.seller_name}</p>
          <p style={{ fontSize: "1.75rem", fontWeight: "bold", color: "var(--primary)", marginBottom: "1rem" }}>${product.price.toFixed(2)}</p>
          <p style={{ marginBottom: "1.5rem" }}>{product.description}</p>
          <p style={{ marginBottom: "1rem", color: product.stock > 0 ? "var(--success)" : "var(--danger)" }}>
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </p>

          {user && product.stock > 0 && (
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "1rem" }}>
              <input type="number" min="1" max={product.stock} value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value))} style={{ width: "80px" }} />
              <button className="btn-primary" onClick={handleOrder}>Buy Now</button>
            </div>
          )}

          {message && <p style={{ color: "var(--success)", marginTop: "0.5rem" }}>{message}</p>}
        </div>
      </div>

      <div style={{ marginTop: "3rem" }}>
        <h2 style={{ marginBottom: "1rem" }}>Reviews ({product.reviews?.length || 0})</h2>

        {product.reviews?.map((r) => (
          <div key={r.id} className="card" style={{ marginBottom: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
              <strong>{r.author_name}</strong>
              <span style={{ color: "var(--accent)" }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
            </div>
            {r.title && <h4 style={{ marginBottom: "0.25rem" }}>{r.title}</h4>}
            <div dangerouslySetInnerHTML={{ __html: r.body }} />
          </div>
        ))}

        {user && (
          <div className="card" style={{ marginTop: "1.5rem" }}>
            <h3 style={{ marginBottom: "1rem" }}>Write a Review</h3>
            <form onSubmit={handleReview}>
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Rating</label>
                <select value={review.rating} onChange={(e) => setReview({ ...review, rating: parseInt(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Title</label>
                <input value={review.title} onChange={(e) => setReview({ ...review, title: e.target.value })} />
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "0.875rem" }}>Review</label>
                <textarea rows={4} value={review.body} onChange={(e) => setReview({ ...review, body: e.target.value })} />
              </div>
              <button type="submit" className="btn-primary">Submit Review</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
