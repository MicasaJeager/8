const hre = require("hardhat");

async function main() {
  const factory = await hre.ethers.getContractFactory("LogisticsSupplyChain");
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  console.log("LogisticsSupplyChain deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
