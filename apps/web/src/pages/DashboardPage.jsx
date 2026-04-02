import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiBase, authHeaders } from "../api";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [sale, setSale] = useState(null);
  const [coupon, setCoupon] = useState("");
  const [couponStatus, setCouponStatus] = useState("");
  const [subscription, setSubscription] = useState(null);
  const [credits, setCredits] = useState(null);
  const [error, setError] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");

  useEffect(() => {
    fetch(`${apiBase}/plans`)
      .then((r) => r.json())
      .then((d) => {
        setPlans(d.plans || []);
        setSale(d.sale || null);
      })
      .catch(() => setError("Failed to load plans"));
  }, []);

  useEffect(() => {
    fetch(`${apiBase}/subscription`, { headers: { ...authHeaders() } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setSubscription(d.subscription);
        setCredits(d.credits);
      })
      .catch(() => {
        setSubscription(null);
        setCredits(null);
      });
  }, []);

  async function applyCoupon() {
    setCouponStatus("");
    setError("");
    const res = await fetch(`${apiBase}/apply-coupon`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ code: coupon }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Coupon invalid");
      return;
    }
    setCouponStatus(`Coupon OK: ${data.percentOff}% off first payment`);
  }

  async function subscribe() {
    setError("");
    if (!selectedPlanId) {
      setError("Select a plan");
      return;
    }
    const body = { planId: Number(selectedPlanId) };
    if (coupon.trim()) body.couponCode = coupon.trim();
    const res = await fetch(`${apiBase}/create-checkout-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Checkout failed");
      return;
    }
    if (data.url) window.location.href = data.url;
  }

  async function buyCredits() {
    setError("");
    const res = await fetch(`${apiBase}/buy-credits`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Could not start credits checkout");
      return;
    }
    if (data.url) window.location.href = data.url;
  }

  const sixMonth = plans.filter((p) => p.duration_type === "6_month");
  const oneYear = plans.filter((p) => p.duration_type === "1_year");

  function renderPlanPrice(p) {
    const full = Number(p.price);
    const creditsLabel = `${p.credits} credits`;
    if (!sale?.active) {
      return (
        <span className="plan-meta">
          ${full.toFixed(2)} · {creditsLabel}
        </span>
      );
    }
    const pct = Number(sale.percentOff);
    const discounted = full * (1 - pct / 100);
    return (
      <span className="plan-meta">
        <span className="price-struck">${full.toFixed(2)}</span>{" "}
        <span className="price-sale">${discounted.toFixed(2)}</span> first payment · {creditsLabel}
      </span>
    );
  }

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div>
          <h1 className="dash-title">Subscription & credits</h1>
          <p className="dash-sub">
            Signed in as <strong>{user?.email}</strong>
          </p>
        </div>
        <div className="dash-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
          >
            Switch account
          </button>
          <button type="button" className="btn btn-outline" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </header>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      {sale?.active ? (
        <div className="sale-banner" role="status">
          <strong>{sale.name}</strong>: {sale.percentOff}% off first payment
          {sale.endsAt ? (
            <span className="sale-banner-end">
              {" "}
              — ends {new Date(sale.endsAt).toLocaleString()}
            </span>
          ) : null}
        </div>
      ) : null}

      <section className="panel">
        <h2 className="panel-title">Your balance</h2>
        <div className="stat-grid">
          <div className="stat">
            <span className="stat-label">Credits</span>
            <span className="stat-value">{credits != null ? credits.balance : "—"}</span>
          </div>
          <div className="stat stat-wide">
            <span className="stat-label">Subscription</span>
            {subscription ? (
              <pre className="stat-pre">{JSON.stringify(subscription, null, 2)}</pre>
            ) : (
              <span className="stat-muted">No active subscription yet</span>
            )}
          </div>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Plans</h2>
        <div className="plan-grid">
          <div>
            <h3 className="plan-heading">6 months</h3>
            <ul className="plan-list">
              {sixMonth.map((p) => (
                <li key={p.id}>
                  <label className="plan-option">
                    <input
                      type="radio"
                      name="plan"
                      checked={String(selectedPlanId) === String(p.id)}
                      onChange={() => setSelectedPlanId(String(p.id))}
                    />
                    <span>
                      <span className="plan-name">{p.name}</span>
                      {renderPlanPrice(p)}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="plan-heading">1 year</h3>
            <ul className="plan-list">
              {oneYear.map((p) => (
                <li key={p.id}>
                  <label className="plan-option">
                    <input
                      type="radio"
                      name="plan"
                      checked={String(selectedPlanId) === String(p.id)}
                      onChange={() => setSelectedPlanId(String(p.id))}
                    />
                    <span>
                      <span className="plan-name">{p.name}</span>
                      {renderPlanPrice(p)}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Coupon</h2>
        <p className="panel-hint">Optional — first billing only. Cannot combine with an active sale.</p>
        <div className="inline-row">
          <input
            className="input-grow"
            value={coupon}
            onChange={(e) => setCoupon(e.target.value)}
            placeholder="Coupon code"
          />
          <button type="button" className="btn btn-secondary" onClick={applyCoupon}>
            Validate
          </button>
        </div>
        {couponStatus ? <p className="coupon-ok">{couponStatus}</p> : null}
      </section>

      <section className="panel panel-actions">
        <button type="button" className="btn btn-primary" onClick={subscribe}>
          Subscribe with Stripe
        </button>
        <button type="button" className="btn btn-outline" onClick={buyCredits}>
          Buy credits
        </button>
      </section>

      <p className="dash-admin-link">
        <Link to="/update-sale-date">Manage sale dates (admin)</Link>
      </p>
    </div>
  );
}
