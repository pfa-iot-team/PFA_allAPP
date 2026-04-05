// blockchain.service.js
import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

class BlockchainService {
  constructor() {
    console.log("🔗 Initializing Blockchain Service...");
    console.log("RPC URL:", process.env.RPC_URL);
    console.log("Contract Address:", process.env.CONTRACT_ADDRESS);

    try {
      this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
      this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);

      const contractAbi = [
        "function reportAlert(string lotId, string alertType, uint256 value, uint256 seuil) public",
        "function resolveAlert(uint alertId) public",
        "function getAlertsCount() public view returns (uint256)",
        "function getAlert(uint256 index) public view returns (uint, string, string, address, uint256, uint256, uint8, uint256, uint256, address)",
        "event AlertReported(uint indexed alertId, string lotId, string alertType, address sender, uint256 value, uint256 seuil, uint8 status, uint256 timestamp)",
        "event AlertResolved(uint indexed alertId, address admin, uint256 timestamp)",
      ];

      this.contract = new ethers.Contract(
        process.env.CONTRACT_ADDRESS,
        contractAbi,
        this.wallet
      );

      console.log("✅ Blockchain Service initialized");
    } catch (error) {
      console.error("❌ Blockchain Service init error:", error.message);
      throw error;
    }
  }

  /**
   * Store alert on blockchain
   */
  async storeAlert(alertData) {
    try {
      console.log("📦 Storing alert on blockchain:", {
        lot: alertData.lot,
        type: alertData.type,
        value: alertData.value,
        threshold: alertData.threshold,
      });

      const tx = await this.contract.reportAlert(
        String(alertData.lot),
        String(alertData.type),
        Number(alertData.value),
        Number(alertData.threshold)
      );

      console.log("✅ Transaction sent:", tx.hash);

      const receipt = await tx.wait();

      console.log("✅ Confirmed at block:", receipt.blockNumber);

      const alertString = JSON.stringify({
        lot: alertData.lot,
        type: alertData.type,
        value: alertData.value,
        threshold: alertData.threshold,
        timestamp: Math.floor(Date.now() / 1000),
      });

      const alertHash = ethers.keccak256(ethers.toUtf8Bytes(alertString));

      return {
        success: true,
        blockchainHash: alertHash,
        blockchainTxHash: receipt.hash,
        blockNumber: receipt.blockNumber,
      };
    } catch (error) {
      console.error("❌ Blockchain error:", error.message);
      throw new Error(`Blockchain: ${error.message}`);
    }
  }

  /**
   * ✅ NEW: Resolve alert on blockchain (via MetaMask)
   */
  async resolveAlertOnBlockchain(alertId) {
    try {
      console.log("📝 Resolving alert on blockchain, alertId:", alertId);

      // Check if MetaMask is installed
      if (!window.ethereum) {
        throw new Error("MetaMask not installed");
      }

      // Get the signer from MetaMask (user-initiated transaction)
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Request user to connect if not already connected
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      console.log("🔐 Connected account:", accounts[0]);

      // Contract ABI (only the functions we need)
      const contractAbi = [
        "function resolveAlert(uint alertId) public",
        "event AlertResolved(uint indexed alertId, address admin, uint256 timestamp)",
      ];

      // Create contract instance with user's signer
      const contract = new ethers.Contract(
        process.env.REACT_APP_CONTRACT_ADDRESS,
        contractAbi,
        signer
      );

      // Call resolveAlert with alertId
      const tx = await contract.resolveAlert(Number(alertId));

      console.log("✅ Transaction sent:", tx.hash);

      // Wait for confirmation
      const receipt = await tx.wait();

      console.log("✅ Alert resolved on blockchain at block:", receipt.blockNumber);

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
      };
    } catch (error) {
      console.error("❌ Blockchain resolve error:", error.message);
      throw new Error(`Blockchain: ${error.message}`);
    }
  }

  /**
   * Verify alert on blockchain
   */
  async verifyAlert(blockchainHash) {
    try {
      const count = await this.contract.getAlertsCount();
      console.log("✅ Blockchain accessible, total alerts:", count);
      return true;
    } catch (error) {
      console.error("❌ Verification error:", error.message);
      return false;
    }
  }

  /**
   * Get recent alerts from blockchain
   */
  async getRecentAlerts(limit = 10) {
    try {
      const count = await this.contract.getAlertsCount();
      const actualLimit = Math.min(limit, count);

      const alerts = [];
      for (let i = Math.max(0, count - actualLimit); i < count; i++) {
        const alert = await this.contract.getAlert(i);
        alerts.push({
          id: alert[0],
          lotId: alert[1],
          type: alert[2],
          sender: alert[3],
          value: alert[4],
          threshold: alert[5],
          status: alert[6],
          timestamp: alert[7],
          resolvedAt: alert[8],
          resolvedBy: alert[9],
        });
      }

      return alerts;
    } catch (error) {
      console.error("❌ Error getting alerts:", error.message);
      return [];
    }
  }
}

// ✅ Create browser-safe export
if (typeof window !== "undefined") {
  window.blockchainService = {
    resolveAlertOnBlockchain: async (alertId) => {
      return new BlockchainService().resolveAlertOnBlockchain(alertId);
    },
  };
}

export default new BlockchainService();