import React, { useState } from "react";
import api from "../services/api"; // use your axios instance
import { useNavigate } from "react-router-dom";
import "../templates/register.css";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ADMIN"); // default role
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); // reset error

    try {
      const res = await api.post("/auth/register", {
        name,
        email,
        password,
        role, // include role in request
      });

      console.log("User registered:", res.data);
      navigate("/login");
    } catch (err) {
      console.error(err.response?.data?.message || err.message);
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <h2>Register</h2>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <form className="register-form" onSubmit={handleSubmit}>
          <input
            className="register-input"
            type="text"
            name="name"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
          />

          <input
            className="register-input"
            type="email"
            name="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />

          <input
            className="register-input"
            type="password"
            name="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />

          <select
            className="register-input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          >
            <option value="ADMIN">Admin</option>
            <option value="TRANSPORTER">Transporter</option>
            <option value="PHARMACY">Pharmacy</option>
          </select>

          <button className="register-button" type="submit">
            Register
          </button>
        </form>

        <p className="register-footer">
          Already have an account?{" "}
          <span className="register-link" onClick={() => navigate("/login")}>
            Login
          </span>
        </p>
      </div>
    </div>
  );
};

export default Register;