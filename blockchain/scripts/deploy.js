const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {

  // 1️⃣ Get contract factory
  const Contract = await hre.ethers.getContractFactory("SensorDataV1");

  // 2️⃣ Deploy contract
  const contract = await Contract.deploy();

  // 3️⃣ Wait for deployment
  await contract.waitForDeployment();

  // 4️⃣ Get deployed address
  const address = await contract.getAddress();

  console.log("Contract deployed to:", address);

  // 5️⃣ Path to backend .env
  const backendEnvPath = path.resolve(__dirname, "../../pfa_backend/.env");

  // 6️⃣ Read existing .env content
  let existingContent = "";

  if (fs.existsSync(backendEnvPath)) {
    existingContent = fs.readFileSync(backendEnvPath, "utf-8");
  }

  // 7️⃣ Remove old CONTRACT_ADDRESS if exists
  const updatedContent = existingContent
    .split("\n")
    .filter(line => !line.startsWith("CONTRACT_ADDRESS="))
    .join("\n");

  // 8️⃣ Add new CONTRACT_ADDRESS
  const finalContent = `${updatedContent}
CONTRACT_ADDRESS=${address}
`;

  // 9️⃣ Write back safely
  fs.writeFileSync(backendEnvPath, finalContent);

  console.log("Backend .env updated safely ✅");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});