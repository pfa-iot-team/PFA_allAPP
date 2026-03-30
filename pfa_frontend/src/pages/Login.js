import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../templates/login.css";
import { ethers } from "ethers";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  // ----- Email / Password login -----
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      navigate("/dashboard");
    } catch (err) {
      alert("Invalid email or password");
    }
  };

  // ----- MetaMask Admin Login -----
  const loginAdminWithMetaMask = async () => {
    try {
      if (!window.ethereum) {
        alert("Please install MetaMask");
        return;
      }

      // Connect MetaMask
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      // 1️⃣ Request nonce from backend
      const nonceRes = await axios.post(
        "http://localhost:5000/api/auth/admin/nonce",
        { walletAddress: address } // must match backend
      );
      const nonce = nonceRes.data.nonce;

      // 2️⃣ Sign the nonce message
      const message = `Admin login nonce: ${nonce}`;
      const signature = await signer.signMessage(message);

      console.log("Message:", message);
      console.log("Signature:", signature);

      // 3️⃣ Verify signature with backend
      const verifyRes = await axios.post(
        "http://localhost:5000/api/auth/admin/verify",
        { walletAddress: address, message, signature }
      );

      // 4️⃣ Save JWT and redirect
      localStorage.setItem("token", verifyRes.data.token);
      navigate("/dashboard");

    } catch (err) {
      console.error("MetaMask login error:", err.response?.data || err.message);
      alert("MetaMask login failed: " + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h2>Login</h2>

        {/* Email / Password login */}
        <form className="login-form" onSubmit={handleSubmit}>
          <input
            className="login-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="login-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button className="login-button" type="submit">Login</button>
        </form>

        <p className="register-footer">
          Create new account?{" "}
          <span className="register-link" onClick={() => navigate("/register")}>
            Register
          </span>
        </p>
      </div>

      {/* MetaMask login button */}
      <button className="login-button" onClick={loginAdminWithMetaMask}>
        Login as Admin with MetaMask
      </button>
    </div>
  );
};

export default Login;