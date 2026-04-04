const hre = require("hardhat");
const { upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  // 1️⃣ Get deployer
  const [deployer] = await hre.ethers.getSigners();
  console.log("🚀 Deploying with:", deployer.address);

  // 2️⃣ Get contract factory (V2, not V1!)
  const Contract = await hre.ethers.getContractFactory("SensorDataV2");

  // 3️⃣ Deploy proxy WITH initializer (VERY IMPORTANT)
  const proxy = await upgrades.deployProxy(
    Contract,
    [deployer.address], // initialize(initialOwner)
    {
      initializer: "initialize",
      kind: "uups", // ✅ ensure UUPS
    }
  );

  // 4️⃣ Wait for deployment
  await proxy.waitForDeployment();

  // 5️⃣ Get proxy address (THIS is what backend must use)
  const address = await proxy.getAddress();

  console.log("✅ Proxy deployed to:", address);

  // 6️⃣ Path to backend .env
  const backendEnvPath = path.resolve(__dirname, "../../pfa_backend/.env");

  let existingContent = "";

  if (fs.existsSync(backendEnvPath)) {
    existingContent = fs.readFileSync(backendEnvPath, "utf-8");
  }

  // 7️⃣ Remove old CONTRACT_ADDRESS safely
  const updatedContent = existingContent
    .split("\n")
    .filter(line => !line.startsWith("CONTRACT_ADDRESS="))
    .join("\n");

  // 8️⃣ Add new CONTRACT_ADDRESS (proxy)
  const finalContent = `${updatedContent}
CONTRACT_ADDRESS=${address}
`;

  fs.writeFileSync(backendEnvPath, finalContent);

  console.log("✅ Backend .env updated safely");
  console.log("🎯 READY: Blockchain + Backend connected");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});