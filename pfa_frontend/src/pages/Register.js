import React,{useState} from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom"; 
import "../templates/register.css";
const Register=()=>{
    const [name,setName]=useState("");
    const [email,setEmail]=useState("");
    const [password,setPassword]=useState("");
    const navigate=useNavigate();
    const handleSubmit=async(e)=>{
        e.preventDefault();
        try {
            await axios.post("http://localhost:5000/api/auth/register", {
                name,
                email,
                password,
                });

            navigate("/login");
        }catch(err){
            alert("Registration failed");
        }
    }
    return (
    <div className="register-page">
      <div className="register-card">
        <h2>Register</h2>

        <form className="register-form" onSubmit={handleSubmit}>
          <input
            className="register-input"
            type="text"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            className="register-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            className="register-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button className="register-button" type="submit">
            Register
          </button>
        </form>

        <p className="register-footer">
          Already have an account?{" "}
          <span
            className="register-link"
            onClick={() => navigate("/login")}
          >
            Login
          </span>
        </p>
      </div>
    </div>
  );
};
export default Register;
