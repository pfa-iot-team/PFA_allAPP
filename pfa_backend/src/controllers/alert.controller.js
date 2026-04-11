// pfa_backend/src/controllers/alert.controller.js
import Alert from "../models/Alert.js";
import Lot from "../models/Lot.js";
import blockchainService from "../services/blockchain.service.js";
import mongoose from "mongoose";

// ✅ Helper: find lot by any identifier
const findLot = async (lotIdentifier) => {
  if (!lotIdentifier) return null;

  let lotDoc = null;

  // Try ObjectId
  if (mongoose.Types.ObjectId.isValid(lotIdentifier)) {
    try {
      lotDoc = await Lot.findById(lotIdentifier);
    } catch {}
  }

  // Try customId
  if (!lotDoc) {
    lotDoc = await Lot.findOne({ customId: lotIdentifier });
  }

  // Try lotId field
  if (!lotDoc) {
    lotDoc = await Lot.findOne({ lotId: lotIdentifier });
  }

  // Try esp32Id / deviceId field
  if (!lotDoc) {
    lotDoc = await Lot.findOne({
      $or: [
        { esp32Id: lotIdentifier },
        { deviceId: lotIdentifier },
      ],
    });
  }

  return lotDoc;
};

// ============================================================
// ✅ CREATE ALERT WITH BLOCKCHAIN
// ============================================================
export const createAlert = async (req, res) => {
  try {
    const { lot, type, value, threshold, esp32Id } = req.body;

    console.log("📝 Creating alert:", { lot, type, value, threshold });

    // Find lot
    let lotDoc = await findLot(lot);

    // Also try esp32Id if provided
    if (!lotDoc && esp32Id) {
      lotDoc = await findLot(esp32Id);
    }

    if (!lotDoc) {
      console.error("❌ Lot not found:", lot);
      return res.status(404).json({ error: "Lot not found" });
    }

    console.log("✅ Lot found:", lotDoc._id.toString());

    // ─── Store on Blockchain ────────────────────────────────────────
    let blockchainResult = null;
    let blockchainAlertId = null;

    try {
      blockchainResult = await blockchainService.storeAlert({
        lot: lotDoc._id.toString(),
        type,
        value: Number(value),
        threshold: Number(threshold),
      });

      // ✅ Extract the blockchain alert ID
      blockchainAlertId =
        blockchainResult?.alertId ||
        blockchainResult?.blockchainAlertId ||
        null;

      console.log("✅ Alert stored on blockchain");
      console.log("🔢 Blockchain Alert ID:", blockchainAlertId);
      console.log("📝 TX Hash:", blockchainResult?.blockchainTxHash);
    } catch (blockchainError) {
      console.warn(
        "⚠️ Blockchain error (continuing anyway):",
        blockchainError.message
      );
    }

    // ─── Save to MongoDB ────────────────────────────────────────────
    const alert = new Alert({
      lot: lotDoc._id,
      type,
      value: Number(value),
      threshold: Number(threshold),
      status: "OPEN",
      // ✅ Store blockchain alert ID for later resolving
      blockchainAlertId: blockchainAlertId,
      blockchainHash: blockchainResult?.blockchainHash || null,
      blockchainTxHash: blockchainResult?.blockchainTxHash || null,
      blockchainVerified: blockchainResult ? true : false,
    });

    await alert.save();

    console.log("✅ Alert saved to MongoDB:", alert._id);
    console.log("🔢 blockchainAlertId:", alert.blockchainAlertId);
    console.log("🔗 blockchainHash:", alert.blockchainHash);
    console.log("📝 blockchainTxHash:", alert.blockchainTxHash);

    res.status(201).json({
      success: true,
      message: "Alert created and stored on blockchain",
      alert: {
        ...alert.toObject(),
        blockchainStored: !!blockchainResult,
      },
    });
  } catch (err) {
    console.error("❌ Error creating alert:", err);
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// ✅ GET ALL ALERTS
// ============================================================
export const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find()
      .populate("lot", "customId")
      .sort({ createdAt: -1 });

    const verifiedAlerts = await Promise.all(
      alerts.map(async (alert) => {
        if (alert.blockchainHash) {
          try {
            const isVerified = await blockchainService.verifyAlert(
              alert.blockchainHash
            );
            return { ...alert.toObject(), blockchainVerified: isVerified };
          } catch (err) {
            console.warn("⚠️ Verification failed:", err.message);
            return alert.toObject();
          }
        }
        return alert.toObject();
      })
    );

    console.log("✅ Fetched all alerts:", alerts.length);
    res.status(200).json(verifiedAlerts);
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// ✅ GET ALERTS BY LOT
// ============================================================
export const getAlertsByLot = async (req, res) => {
  try {
    const { lotId } = req.params;
    console.log("🔍 Fetching alerts for lot:", lotId);

    // Find lot using helper
    const lotDoc = await findLot(lotId);

    if (!lotDoc) {
      console.error("❌ Lot not found:", lotId);
      return res.status(404).json({ error: "Lot not found" });
    }

    const alerts = await Alert.find({ lot: lotDoc._id })
      .populate("lot", "customId")
      .sort({ createdAt: -1 });

    const verifiedAlerts = await Promise.all(
      alerts.map(async (alert) => {
        if (alert.blockchainHash) {
          try {
            const isVerified = await blockchainService.verifyAlert(
              alert.blockchainHash
            );
            return { ...alert.toObject(), blockchainVerified: isVerified };
          } catch (err) {
            console.warn("⚠️ Verification failed:", err.message);
            return alert.toObject();
          }
        }
        return alert.toObject();
      })
    );

    console.log(`✅ Fetched ${alerts.length} alerts for lot`);
    res.status(200).json(verifiedAlerts);
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// ✅ UPDATE ALERT STATUS (MongoDB only)
// ============================================================
export const updateAlertStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["OPEN", "ACKNOWLEDGED", "RESOLVED"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("lot", "customId");

    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    console.log("✅ Alert status updated:", status);
    res.status(200).json({ message: "Updated", alert });
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// ✅ RESOLVE ALERT ON BLOCKCHAIN
// ============================================================
export const resolveAlertOnBlockchain = async (req, res) => {
  try {
    const { id } = req.params;
    const { transactionHash } = req.body;

    console.log("📝 Resolving alert on blockchain:");
    console.log("   ID from URL:", id);
    console.log("   TX from body:", transactionHash);

    if (!id) {
      return res.status(400).json({ error: "Alert ID required in URL" });
    }

    if (!transactionHash) {
      return res
        .status(400)
        .json({ error: "Transaction hash required" });
    }

    const alert = await Alert.findByIdAndUpdate(
      id,
      {
        status: "RESOLVED",
        blockchainResolvedTxHash: transactionHash,
        resolvedAt: new Date(),
      },
      { new: true }
    ).populate("lot", "customId");

    if (!alert) {
      console.error("❌ Alert not found:", id);
      return res.status(404).json({ error: "Alert not found" });
    }

    console.log("✅ Alert resolved:", alert._id);
    console.log("   Status:", alert.status);
    console.log("   TX Hash:", alert.blockchainResolvedTxHash);

    res.status(200).json({
      success: true,
      message: "Alert resolved on blockchain",
      alert,
      transactionHash,
    });
  } catch (err) {
    console.error("❌ Error resolving alert:", err);
    res.status(500).json({
      error: err.message,
      details: err.toString(),
    });
  }
};

// ============================================================
// ✅ DELETE ALERT
// ============================================================
export const deleteAlert = async (req, res) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);

    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    console.log("✅ Alert deleted");
    res.status(204).send();
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};