const { ethers, upgrades } = require("hardhat");

async function main() {
  const SensorDataV2 = await ethers.getContractFactory("SensorDataV2");

  const proxyAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

  const upgraded = await upgrades.upgradeProxy(
    proxyAddress,
    SensorDataV2,
    {
      kind: "uups",
      unsafeAllow: ["missing-initializer-call"],
    }
  );

  console.log("Proxy upgraded at:", await upgraded.getAddress());
}

main();
