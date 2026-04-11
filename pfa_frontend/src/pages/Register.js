// src/pages/Register.js
import React, { useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import "../templates/register.css";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("TRANSPORTER");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();

  // ─── Password strength ────────────────────────────────────────────
  const getPasswordStrength = (pwd) => {
    if (!pwd) return null;
    const hasUpper   = /[A-Z]/.test(pwd);
    const hasLower   = /[a-z]/.test(pwd);
    const hasNumber  = /[0-9]/.test(pwd);
    const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
    const score = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

    if (pwd.length < 6)  return { level: "weak",   label: "Weak"   };
    if (score <= 2)      return { level: "medium",  label: "Medium" };
    return               { level: "strong",  label: "Strong" };
  };

  const strength = getPasswordStrength(password);

  // ─── Submit ───────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Client-side validation
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/auth/register", {
        name,
        email,
        password,
        role,
      });

      console.log("User registered:", res.data);
      setSuccess("Account created successfully! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      console.error(err.response?.data?.message || err.message);
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ─── Role config ──────────────────────────────────────────────────
  const roles = [
    { value: "TRANSPORTER", label: "🚚 Transporter" },
    { value: "PHARMACY",    label: "🏥 Pharmacy"    },
  ];

  return (
    <div className="register-page">

      {/* ── Brand ───────────────────────────────────────────────────── */}
      <div className="register-brand">
        <div className="register-brand-icon">💊</div>
        <span className="register-brand-name">PharmaTrack</span>
        <span className="register-brand-tagline">
          Pharmaceutical Supply Chain Management
        </span>
      </div>

      {/* ── Card ────────────────────────────────────────────────────── */}
      <div className="register-card">

        {/* Header */}
        <div className="register-card-header">
          <h2>Create Account</h2>
          <p className="register-card-subtitle">
            Join PharmaTrack to start monitoring shipments
          </p>
        </div>

        {/* ── Error Alert ─────────────────────────────────────────── */}
        {error && (
          <div className="register-alert error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* ── Success Alert ────────────────────────────────────────── */}
        {success && (
          <div className="register-alert success">
            <span>✅</span>
            <span>{success}</span>
          </div>
        )}

        {/* ── Form ────────────────────────────────────────────────── */}
        <form className="register-form" onSubmit={handleSubmit} noValidate>

          {/* Full Name */}
          <div className="register-input-wrapper">
            <label className="register-input-label" htmlFor="name">
              Full Name
            </label>
            <div className="register-input-group">
              <span className="register-input-icon">👤</span>
              <input
                id="name"
                type="text"
                className="register-input"
                placeholder="John Doe"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                required
                autoComplete="name"
                disabled={loading}
              />
            </div>
          </div>

          {/* Email */}
          <div className="register-input-wrapper">
            <label className="register-input-label" htmlFor="reg-email">
              Email Address
            </label>
            <div className="register-input-group">
              <span className="register-input-icon">✉️</span>
              <input
                id="reg-email"
                type="email"
                className="register-input"
                placeholder="you@pharmatrack.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                required
                autoComplete="email"
                disabled={loading}
              />
            </div>
          </div>

          {/* Password + Confirm in a row */}
          <div className="register-row">

            {/* Password */}
            <div className="register-input-wrapper">
              <label className="register-input-label" htmlFor="reg-password">
                Password
              </label>
              <div className="register-input-group">
                <span className="register-input-icon">🔒</span>
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  className="register-input"
                  placeholder="Min. 6 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  required
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="register-toggle"
                  onClick={() => setShowPassword((p) => !p)}
                  tabIndex={-1}
                  aria-label="Toggle password"
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>

              {/* Password strength bar */}
              {password && strength && (
                <div className="password-strength">
                  <div className="password-strength-bar">
                    <div
                      className={`password-strength-fill ${strength.level}`}
                    />
                  </div>
                  <span
                    className={`password-strength-label ${strength.level}`}
                  >
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="register-input-wrapper">
              <label className="register-input-label" htmlFor="confirm-password">
                Confirm Password
              </label>
              <div className="register-input-group">
                <span className="register-input-icon">🔑</span>
                <input
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  className="register-input"
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  required
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="register-toggle"
                  onClick={() => setShowConfirm((p) => !p)}
                  tabIndex={-1}
                  aria-label="Toggle confirm password"
                >
                  {showConfirm ? "🙈" : "👁️"}
                </button>
              </div>

              {/* Match indicator */}
              {confirmPassword && (
                <span
                  className={`register-field-hint ${
                    password === confirmPassword ? "match" : "no-match"
                  }`}
                >
                  {password === confirmPassword
                    ? "✅ Passwords match"
                    : "❌ Passwords do not match"}
                </span>
              )}
            </div>
          </div>

          {/* Role */}
          <div className="register-input-wrapper">
            <label className="register-input-label" htmlFor="role">
              Account Role
            </label>
            <div className="register-input-group">
              <span className="register-input-icon">🎭</span>
              <select
                id="role"
                className="register-input select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
                disabled={loading}
              >
                {roles.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="register-btn-spinner" />
                Creating account...
              </>
            ) : (
              "Create Account →"
            )}
          </button>
        </form>

        {/* ── Footer ───────────────────────────────────────────────── */}
        <p className="register-footer">
          Already have an account?{" "}
          <span
            className="register-link"
            onClick={() => !loading && navigate("/login")}
          >
            Sign in
          </span>
        </p>
      </div>

      {/* ── Bottom tag ──────────────────────────────────────────────── */}
      <div className="register-bottom-tag">
        <span>🔗 Secured by blockchain technology</span>
      </div>

    </div>
  );
};

export default Register;