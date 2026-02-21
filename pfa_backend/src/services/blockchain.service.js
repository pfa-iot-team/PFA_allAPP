import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

const wallet = new ethers.Wallet(
  process.env.PRIVATE_KEY,
  provider
);

const contractAbi = [
  "function storeCriticalReading(string lotId, uint256 temperature, uint256 humidity, uint256 light, int256 lat, int256 lng)",
  "function getReading(string lotId) view returns (uint256,uint256,uint256,int256,int256,uint256)"
];

const contract = new ethers.Contract(
  process.env.CONTRACT_ADDRESS,
  contractAbi,
  wallet
);

export async function storeCriticalReading(reading) {
  try {
    const tx = await contract.storeCriticalReading(
      String(reading.lotId),
      Number(reading.temperature),
      Number(reading.humidity),
      Number(reading.light),
      Number(reading.gps.lat),
      Number(reading.gps.lng)
    );

    await tx.wait();

    console.log(
      `🚨 Critical reading stored on blockchain for lot ${reading.lotId}`
    );
  } catch (error) {
    console.error("❌ Blockchain error:", error.reason || error);
  }
}