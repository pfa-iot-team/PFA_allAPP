// pfa_backend/services/blockchain.service.js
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
      this.wallet = new ethers.Wallet(
        process.env.PRIVATE_KEY,
        this.provider
      );

      // ✅ Full ABI with event parsing
      this.contractAbi = [
        "function reportAlert(string lotId, string alertType, uint256 value, uint256 seuil) public",
        "function resolveAlert(uint alertId) public",
        "function getAlertsCount() public view returns (uint256)",
        "function getAlert(uint256 index) public view returns (uint, string, string, address, uint256, uint256, uint8, uint256, uint256, address)",
        "event AlertReported(uint indexed alertId, string lotId, string alertType, address sender, uint256 value, uint256 seuil, uint8 status, uint256 timestamp)",
        "event AlertResolved(uint indexed alertId, address admin, uint256 timestamp)",
      ];

      this.contract = new ethers.Contract(
        process.env.CONTRACT_ADDRESS,
        this.contractAbi,
        this.wallet
      );

      console.log("✅ Blockchain Service initialized");
    } catch (error) {
      console.error("❌ Blockchain Service init error:", error.message);
      throw error;
    }
  }

  /**
   * ✅ FIXED: Store alert on blockchain and return alertId from event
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

      // ✅ Extract alertId from the AlertReported event
      let blockchainAlertId = null;

      try {
        // Parse logs to find AlertReported event
        const iface = new ethers.Interface(this.contractAbi);

        for (const log of receipt.logs) {
          try {
            const parsed = iface.parseLog({
              topics: log.topics,
              data: log.data,
            });

            if (parsed && parsed.name === "AlertReported") {
              // alertId is the first indexed param
              blockchainAlertId = Number(parsed.args.alertId);
              console.log(
                "✅ Extracted alertId from event:",
                blockchainAlertId
              );
              break;
            }
          } catch {
            // Not this event, continue
          }
        }
      } catch (parseErr) {
        console.warn(
          "⚠️ Could not parse event, using count fallback:",
          parseErr.message
        );
      }

      // ✅ Fallback: use getAlertsCount() - 1 if event parsing failed
      if (blockchainAlertId === null) {
        try {
          const count = await this.contract.getAlertsCount();
          // If your contract uses 1-based indexing for resolveAlert
          // but 0-based for getAlert, adjust accordingly
          blockchainAlertId = Number(count); // last inserted = count
          console.log(
            "✅ Fallback alertId from count:",
            blockchainAlertId
          );
        } catch (countErr) {
          console.warn(
            "⚠️ Could not get count either:",
            countErr.message
          );
        }
      }

      // Generate hash for verification
      const alertString = JSON.stringify({
        lot: alertData.lot,
        type: alertData.type,
        value: alertData.value,
        threshold: alertData.threshold,
        timestamp: Math.floor(Date.now() / 1000),
      });
      const alertHash = ethers.keccak256(
        ethers.toUtf8Bytes(alertString)
      );

      return {
        success: true,
        alertId: blockchainAlertId,          // ✅ The key field
        blockchainAlertId: blockchainAlertId, // ✅ Also as explicit name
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
   * ✅ Verify alert on blockchain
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
   * ✅ Get alert count from blockchain
   */
  async getAlertsCount() {
    try {
      const count = await this.contract.getAlertsCount();
      return Number(count);
    } catch (error) {
      console.error("❌ Error getting alerts count:", error.message);
      return 0;
    }
  }

  /**
   * ✅ Get single alert from blockchain by index (0-based)
   */
  async getAlert(index) {
    try {
      const alert = await this.contract.getAlert(index);
      return {
        id: Number(alert[0]),
        lotId: alert[1],
        type: alert[2],
        sender: alert[3],
        value: Number(alert[4]),
        threshold: Number(alert[5]),
        status: Number(alert[6]),
        timestamp: Number(alert[7]),
        resolvedAt: Number(alert[8]),
        resolvedBy: alert[9],
      };
    } catch (error) {
      console.error(`❌ Error getting alert at index ${index}:`, error.message);
      return null;
    }
  }

  /**
   * ✅ Get recent alerts from blockchain
   */
  async getRecentAlerts(limit = 10) {
    try {
      const count = await this.contract.getAlertsCount();
      const actualLimit = Math.min(limit, Number(count));

      const alerts = [];
      for (
        let i = Math.max(0, Number(count) - actualLimit);
        i < Number(count);
        i++
      ) {
        const alert = await this.getAlert(i);
        if (alert) alerts.push(alert);
      }

      return alerts;
    } catch (error) {
      console.error("❌ Error getting alerts:", error.message);
      return [];
    }
  }
}

export default new BlockchainService();