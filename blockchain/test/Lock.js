const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Lock contract", function () {
  let lock;
  let owner;

  beforeEach(async function () {
    [owner] = await ethers.getSigners();

    const Lock = await ethers.getContractFactory("Lock");
    // Pass the owner address to the constructor
    lock = await Lock.deploy(owner.address);
    await lock.deployed();
  });

  it("Should deploy correctly", async function () {
    expect(await lock.owner()).to.equal(owner.address);
  });
});
