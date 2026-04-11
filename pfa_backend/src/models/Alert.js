// pfa_backend/src/models/Alert.js
import mongoose from "mongoose";

const AlertSchema = new mongoose.Schema({
  lot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Lot",
    required: true,
  },
  type: {
    type: String,
    enum: [
      "TEMP_HIGH",
      "TEMP_LOW",
      "HUM_HIGH",
      "HUM_LOW",
      "LIGHT_HIGH",
      "LIGHT_LOW",
      "GPS_ANOMALY",
    ],
    required: true,
  },
  value: {
    type: Number,
    required: true,
  },
  threshold: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
    default: "OPEN",
  },
  // ✅ NEW: stores the blockchain counter ID for resolveAlert()
  blockchainAlertId: {
    type: Number,
    default: null,
  },
  blockchainHash: {
    type: String,
    default: null,
  },
  blockchainTxHash: {
    type: String,
    default: null,
  },
  blockchainResolvedTxHash: {
    type: String,
    default: null,
  },
  blockchainVerified: {
    type: Boolean,
    default: false,
  },
  resolvedAt: {
    type: Date,
  },
},
{ timestamps: true }
);

const Alert = mongoose.model("Alert", AlertSchema);
export default Alert;