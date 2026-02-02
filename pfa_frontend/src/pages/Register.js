import React,{useState} from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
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
    return(
        <div style={{maxWidth:"400px",margin:"100px auto"}}>
            <h2>Register</h2>
            <form onSubmit={handleSubmit}>
                <input type="text" placeholder="Full name" value={name} onChange={(e)=>setName(e.target.value)} required/>
                <input type="email" placeholder="EMAIL" value={email} onChange={(e)=>setEmail(e.target.value)} required/>
                <input type="password" placeholder="PASSWORD" value={password} onChange={(e)=>setPassword(e.target.value)} required/>
                <button type="submit">Register</button>
            </form>
            <p>Already have an account ?{" "}
                <span
                    style={{ color: "blue", cursor: "pointer" }}
                    onClick={() => navigate("/login")}
                    >
                    Login
                </span>
            </p>
        </div>
    );
};
export default Register;
