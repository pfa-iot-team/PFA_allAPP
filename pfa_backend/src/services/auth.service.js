import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

/* ================= REGISTER USER ================= */
export const registerUser = async (data) => {

  // 1️⃣ Check if email already exists
  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new Error("Email already exists");
  }

  // 2️⃣ Hash password before saving
  const hashedPassword = await bcrypt.hash(data.password, 10);

  // 3️⃣ Create new user in database
  const user = await User.create({
    name: data.name,
    email: data.email,
    password: hashedPassword,

    // ⚠️ For security, better to set default role instead of trusting frontend
    role: data.role || "TRANSPORTER"
  });

  return user;
};


/* ================= LOGIN USER ================= */
export const loginUser = async (email, password) => {

  // 1️⃣ Find user by email
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("Invalid credentials");
  }

  // 2️⃣ Compare password with hashed password
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Invalid credentials");
  }

  // 3️⃣ Generate JWT token WITH ROLE
  const token = jwt.sign(
    {
      id: user._id,
      role: user.role   // 👈 THIS IS WHAT ENABLES ROLE-BASED DASHBOARD
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  // 4️⃣ Return token + safe user info (not password)
  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};