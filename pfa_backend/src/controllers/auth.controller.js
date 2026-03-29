import * as authService from"../services/auth.service.js";
import User from "../models/User.js";
export const register=async(req,res)=>{
    try{
        const user=await authService.registerUser(req.body);
        res.status(201).json({
            message:"User registered successfully",
            user
        });
    }catch(error){
        res.status(400).json({message:error.message});
    }
};
export const login=async(req,res)=>{
    try{
        const{email,password}=req.body;
        const result=await authService.loginUser(email,password);
        res.status(200).json({
            message:"Login Successful",
            token:result.token,
            user:result.user
        });
    }catch(error){
        res.status(401).json({message:error.message});
    }
};


export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("name email");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};