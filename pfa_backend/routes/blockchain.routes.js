// routes/blockchain.routes.js
import express from 'express';
import { getContractInfo } from '../services/blockchain.service.js';

const router = express.Router();

// GET /api/blockchain/contract - Get contract address and ABI
router.get('/contract', (req, res) => {
  try {
    const contractInfo = getContractInfo();
    res.status(200).json(contractInfo);
  } catch (error) {
    console.error("❌ Error getting contract info:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;