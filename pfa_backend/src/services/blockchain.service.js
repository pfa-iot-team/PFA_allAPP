// src/services/blockchain.service.js
import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

// Provider + wallet
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// Smart contract ABI
const contractAbi = [
  "function registerLots(string lotId,string productName,uint256 quantity)",
  "function getLots(string lotId) view returns (string,uint256,uint256)",
  "function reportAlert(string lotId,string alertType,uint256 value,uint256 seuil)",
  "function resolveAlert(uint256 alertId)",
  "function getAlertsCount() view returns (uint256)",
  "function getAlert(uint256 index) view returns (uint,string,string,address,uint256,uint256,uint8,uint256)",
  "event AlertReported(uint indexed alertId,string lotId,string alertType,address sender,uint256 value,uint256 seuil,uint8 status,uint256 timestamp)",
  "event AlertResolved(uint indexed alertId,address admin,uint256 timestamp)"
];

// ✅ Export the contract so other files can import it
export const contract = new ethers.Contract(
  process.env.CONTRACT_ADDRESS,
  contractAbi,
  wallet
);

// Optional helper for storing critical readings on blockchain
export async function storeCriticalReading(reading) {
  try {
    const tx = await contract.reportAlert(
      String(reading.lotId),
      String(reading.alertType),
      Number(reading.value),
      Number(reading.seuil)
    );
    await tx.wait();
    console.log(`🚨 Critical reading stored on blockchain for lot ${reading.lotId}`);
  } catch (error) {
    console.error("❌ Blockchain error:", error.reason || error);
  }
};
export async function saveAlertOnBlockchain(alert) {
  const tx = await contract.reportAlert(
    String(alert.lot),
    String(alert.type),
    Number(alert.value),
    Number(alert.threshold)
  );

  const receipt = await tx.wait();

  return receipt.transactionHash; // 🔥 THIS is key
}