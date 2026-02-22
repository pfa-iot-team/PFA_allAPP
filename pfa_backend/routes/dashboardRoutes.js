import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";

const router = express.Router();

/* ================= DASHBOARD ROUTE ================= */
router.get("/", authMiddleware, async (req, res) => {

  // 1️⃣ Extract role from decoded token
  const role = req.user.role;

  // 2️⃣ If user is admin
  if (role === "ADMIN") {
    return res.status(200).json({
      dashboardType: "admin",
      data: {
        message: "Welcome Admin",
        totalUsers: 150,
        totalTransports: 45
      }
    });
  }

  // 3️⃣ If user is transporteur
  if (role === "TRANSPORTER") {
    return res.status(200).json({
      dashboardType: "transporteur",
      data: {
        message: "Welcome Transporteur",
        assignedTransports: 5,
        completedTransports: 12
      }
    });
  }
  if (role === "PHARMACY") {
    return res.status(200).json({
      dashboardType: "parmacy",
      data: {
        message: "Welcome pharmacy",
        assignedPharmacies: 5,
        completedPharmacies: 12
      }
    });
  }

  // 4️⃣ If role is something unexpected
  return res.status(403).json({
    message: "Unauthorized role"
  });

});

export default router;