// src/pages/Login.js
import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../templates/login.css";
import { ethers } from "ethers";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [metaMaskLoading, setMetaMaskLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // ─── Email / Password Login ───────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        { email, password }
      );
      localStorage.setItem("token", res.data.token);
      setSuccess("Login successful! Redirecting...");
      setTimeout(() => navigate("/dashboard"), 800);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ─── MetaMask Admin Login ─────────────────────────────────────────
  const loginAdminWithMetaMask = async () => {
    setError("");
    setSuccess("");

    if (!window.ethereum) {
      setError("MetaMask is not installed. Please install it to continue.");
      return;
    }

    try {
      setMetaMaskLoading(true);

      // 1️⃣ Connect MetaMask
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      // 2️⃣ Request nonce from backend
      const nonceRes = await axios.post(
        "http://localhost:5000/api/auth/admin/nonce",
        { walletAddress: address }
      );
      const nonce = nonceRes.data.nonce;

      // 3️⃣ Sign the nonce message
      const message = `Admin login nonce: ${nonce}`;
      const signature = await signer.signMessage(message);

      console.log("Message:", message);
      console.log("Signature:", signature);

      // 4️⃣ Verify signature with backend
      const verifyRes = await axios.post(
        "http://localhost:5000/api/auth/admin/verify",
        { walletAddress: address, message, signature }
      );

      // 5️⃣ Save JWT and redirect
      localStorage.setItem("token", verifyRes.data.token);
      setSuccess("MetaMask verified! Redirecting...");
      setTimeout(() => navigate("/dashboard"), 800);
    } catch (err) {
      console.error("MetaMask login error:", err.response?.data || err.message);

      if (err.code === 4001) {
        setError("MetaMask connection rejected by user.");
      } else {
        setError(
          "MetaMask login failed: " +
          (err.response?.data?.message || err.message)
        );
      }
    } finally {
      setMetaMaskLoading(false);
    }
  };

  const isLoading = loading || metaMaskLoading;

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className="login-page">

      {/* ── Brand ───────────────────────────────────────────────────── */}
      <div className="login-brand">
        <div className="login-brand-icon">💊</div>
        <span className="login-brand-name">PharmaTrack</span>
        <span className="login-brand-tagline">
          Pharmaceutical Supply Chain Management
        </span>
      </div>

      {/* ── Card ────────────────────────────────────────────────────── */}
      <div className="login-card">

        {/* Header */}
        <div className="login-card-header">
          <h2>Welcome Back</h2>
          <p className="login-card-subtitle">
            Sign in to your account to continue
          </p>
        </div>

        {/* ── Error Alert ─────────────────────────────────────────── */}
        {error && (
          <div className="login-alert error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* ── Success Alert ────────────────────────────────────────── */}
        {success && (
          <div className="login-alert success">
            <span>✅</span>
            <span>{success}</span>
          </div>
        )}

        {/* ── Email / Password Form ────────────────────────────────── */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>

          {/* Email */}
          <div className="input-wrapper">
            <label className="input-label" htmlFor="email">
              Email Address
            </label>
            <div className="input-group">
              <span className="input-icon">✉️</span>
              <input
                id="email"
                type="email"
                className="login-input"
                placeholder="you@pharmatrack.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                autoComplete="email"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Password */}
          <div className="input-wrapper">
            <label className="input-label" htmlFor="password">
              Password
            </label>
            <div className="input-group">
              <span className="input-icon">🔒</span>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="login-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                autoComplete="current-password"
                disabled={isLoading}
              />
              {/* Show / hide toggle */}
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                aria-label="Toggle password visibility"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className={`login-button ${loading ? "loading" : ""}`}
            disabled={isLoading}
          >
            {loading ? (
              <>
                <span className="btn-spinner" />
                Signing in...
              </>
            ) : (
              "Sign In →"
            )}
          </button>
        </form>

        {/* ── Divider ──────────────────────────────────────────────── */}
        <div className="login-divider">or continue with</div>

        {/* ── MetaMask Button ──────────────────────────────────────── */}
        <button
          className={`metamask-button-card ${
            metaMaskLoading ? "loading" : ""
          }`}
          onClick={loginAdminWithMetaMask}
          disabled={isLoading}
        >
          {metaMaskLoading ? (
            <>
              <span className="btn-spinner metamask-spinner" />
              Connecting MetaMask...
            </>
          ) : (
            <>
              <span className="metamask-icon">🦊</span>
              Login as Admin with MetaMask
            </>
          )}
        </button>

        {/* ── Footer ───────────────────────────────────────────────── */}
        <div className="register-footer">
          Don't have an account?{" "}
          <span
            className="register-link"
            onClick={() => !isLoading && navigate("/register")}
          >
            Create account
          </span>
        </div>
      </div>

      {/* ── Bottom secured tag ───────────────────────────────────────── */}
      <div className="or-separator">
        <span>🔗 Secured by blockchain technology</span>
      </div>

    </div>
  );
};

export default Login;