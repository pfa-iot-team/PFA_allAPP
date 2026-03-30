import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import Lot from "../src/models/Lot.js";
import Seuil from "../src/models/Seuil.js";
import {
  createSeuil,
  getSeuils,
  getSeuil,
  updateSeuilController,
  deleteSeuilController,
} from "../src/controllers/seuil.controller.js";
import {
  createSeuilValidation,
  updateSeuilValidation,
} from "../validation/seuil.validation.js";

const router = express.Router();

// --- Standard CRUD routes ---
router.post("/", authMiddleware, createSeuilValidation, validate, createSeuil);
router.get("/", authMiddleware, getSeuils);
router.get("/:id", authMiddleware, getSeuil);
router.put("/:id", authMiddleware, updateSeuilValidation, validate, updateSeuilController);
router.delete("/:id", authMiddleware, deleteSeuilController);

// --- Global & per-product thresholds for a lot ---
router.get("/global-seuil/:lotProductsId", async (req, res) => {
  try {
    const { lotProductsId } = req.params;

    // 1️⃣ Find the lot by ID and populate products
    const lot = await Lot.findById(lotProductsId).populate("products.productId");
    if (!lot) return res.status(404).json({ message: "Lot not found" });

    // 2️⃣ Extract all product IDs safely
    const productIds = lot.products
      .map((p) => p.productId?._id)
      .filter((id) => id != null);

    if (!productIds.length)
      return res.status(404).json({ message: "No valid products in this lot" });

    // 3️⃣ Fetch seuils for all products
    const seuils = await Seuil.find({ product: { $in: productIds } });

    if (!seuils.length)
      return res.status(404).json({ message: "No seuils found for products" });

    // 4️⃣ Build per-product seuils object
    const seuilsPerProduct = {};
    lot.products.forEach((p) => {
      const s = seuils.find(
        (s) => s.product.toString() === p.productId?._id.toString()
      );
      if (s) {
        seuilsPerProduct[p.productId._id] = {
          TempLow: s.TempLow,
          TempHigh: s.TempHigh,
          HumLow: s.HumLow,
          HumHigh: s.HumHigh,
          LightLow: s.LightLow,
          LightHigh: s.LightHigh,
        };
      }
    });

    // 5️⃣ Compute global thresholds (intersection of all products)
    const globalSeuil = {
      TempLow: Math.max(...seuils.map((s) => s.TempLow)),
      TempHigh: Math.min(...seuils.map((s) => s.TempHigh)),
      HumLow: Math.max(...seuils.map((s) => s.HumLow)),
      HumHigh: Math.min(...seuils.map((s) => s.HumHigh)),
      LightLow: Math.max(...seuils.map((s) => s.LightLow)),
      LightHigh: Math.min(...seuils.map((s) => s.LightHigh)),
    };

    // ⚠️ Ensure thresholds are compatible
    if (globalSeuil.TempLow > globalSeuil.TempHigh ||
        globalSeuil.HumLow > globalSeuil.HumHigh ||
        globalSeuil.LightLow > globalSeuil.LightHigh) {
      console.warn("Incompatible global thresholds", globalSeuil);
    }

    // 6️⃣ Return both per-product and global thresholds
    res.json({ perProduct: seuilsPerProduct, global: globalSeuil });
  } catch (err) {
    console.error("Error in /global-seuil route:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;