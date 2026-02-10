const { ethers, upgrades } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const SensorData = await ethers.getContractFactory("SensorData");

  const proxy = await upgrades.deployProxy(
    SensorData,
    [deployer.address], // initializer argument
    { kind: "uups" }
  );

  await proxy.waitForDeployment();

  console.log("SensorData proxy deployed to:", await proxy.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
