const { ethers, upgrades } = require("hardhat");

async function main() {
  const SensorDataV1 = await ethers.getContractFactory("SensorDataV1");

  const proxy = await upgrades.deployProxy(
    SensorDataV1,
    [await (await ethers.getSigners())[0].getAddress()],
    {
      initializer: "initialize",
      unsafeAllow: ["missing-initializer-call"],
    }
  );

  await proxy.waitForDeployment();

  console.log("PROXY ADDRESS:", await proxy.getAddress());
}

main();
