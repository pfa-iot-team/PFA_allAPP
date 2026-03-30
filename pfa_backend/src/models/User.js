import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["ADMIN", "TRANSPORTER", "PHARMACY"],
      default: "PHARMACY"
    },
    walletAddress: {
        type: String,
        unique: true,
        sparse: true
  },nonce: { type: String, default: "0" }
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
