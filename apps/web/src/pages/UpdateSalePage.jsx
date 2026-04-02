import React, { useState } from "react";
import { Link } from "react-router-dom";
import { apiBase } from "../api";

function toDatetimeLocalValue(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function UpdateSalePage() {
  const [adminKey, setAdminKey] = useState("");
  const [name, setName] = useState("Launch Sale");
  const [percentOff, setPercentOff] = useState(25);
  const [active, setActive] = useState(true);
  const [startLocal, setStartLocal] = useState("");
  const [endLocal, setEndLocal] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const headers = () => ({
    "Content-Type": "application/json",
    "X-Admin-Key": adminKey,
  });

  async function loadCurrent() {
    setError("");
    setMessage("");
    if (!adminKey.trim()) {
      setError("Enter the admin key first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/admin/sale`, { headers: headers() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not load sale");
        return;
      }
      if (!data.sale) {
        setMessage("No sale row yet — fill dates and save to create one.");
        return;
      }
      const s = data.sale;
      setName(s.name || "Sale");
      setPercentOff(s.percentOff ?? 25);
      setActive(Boolean(s.active));
      setStartLocal(toDatetimeLocalValue(s.startDate));
      setEndLocal(toDatetimeLocalValue(s.endDate));
      setMessage("Loaded current sale settings.");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    setError("");
    setMessage("");
    if (!adminKey.trim()) {
      setError("Enter the admin key.");
      return;
    }
    if (!startLocal || !endLocal) {
      setError("Start and end date/time are required.");
      return;
    }
    const startDate = new Date(startLocal).toISOString();
    const endDate = new Date(endLocal).toISOString();
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/admin/sale`, {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({
          name,
          percentOff: Number(percentOff),
          active,
          startDate,
          endDate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Save failed");
        return;
      }
      setMessage("Saved. The storefront only shows sale pricing while GET /plans returns sale (dates + active).");
      if (data.sale) {
        setStartLocal(toDatetimeLocalValue(data.sale.startDate));
        setEndLocal(toDatetimeLocalValue(data.sale.endDate));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-card">
        <h1 className="auth-title">Update sale window</h1>
        <p className="auth-lead">
          Set start/end, active flag, and discount %. The public site reads live status from the API — when the
          window ends, customers no longer see sale prices.
        </p>
        <p className="admin-note">
          Use the server secret <code>ADMIN_SECRET</code> (same value in <code>apps/api/.env</code>). Never put
          this key in frontend env files.
        </p>

        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}
        {message ? (
          <div className="alert alert-ok" role="status">
            {message}
          </div>
        ) : null}

        <label className="field">
          <span>Admin key</span>
          <input
            type="password"
            autoComplete="off"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            placeholder="Matches ADMIN_SECRET on the API"
          />
        </label>

        <div className="inline-row admin-actions">
          <button type="button" className="btn btn-secondary" onClick={loadCurrent} disabled={loading}>
            Load current
          </button>
        </div>

        <div className="admin-form-grid">
          <label className="field">
            <span>Sale name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>Percent off (first invoice)</span>
            <input
              type="number"
              min={1}
              max={100}
              value={percentOff}
              onChange={(e) => setPercentOff(e.target.value)}
            />
          </label>
          <label className="field field-checkbox">
            <span>
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Sale active
            </span>
          </label>
          <label className="field">
            <span>Start (local)</span>
            <input
              type="datetime-local"
              value={startLocal}
              onChange={(e) => setStartLocal(e.target.value)}
            />
          </label>
          <label className="field">
            <span>End (local)</span>
            <input
              type="datetime-local"
              value={endLocal}
              onChange={(e) => setEndLocal(e.target.value)}
            />
          </label>
        </div>

        <button type="button" className="btn btn-primary" onClick={save} disabled={loading}>
          {loading ? "Saving…" : "Save sale"}
        </button>

        <p className="auth-footer">
          <Link to="/">Back to app</Link>
        </p>
      </div>
    </div>
  );
}
