const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LogisticsSupplyChain", function () {
  let supplyChain;
  let manufacturer;
  let distributor;
  let retailer;

  beforeEach(async function () {
    [manufacturer, distributor, retailer] = await ethers.getSigners();

    const factory = await ethers.getContractFactory("LogisticsSupplyChain");
    supplyChain = await factory.deploy();
    await supplyChain.waitForDeployment();

    await supplyChain.setRole(distributor.address, 2);
    await supplyChain.setRole(retailer.address, 3);
  });

  it("runs full manufacturer -> distributor -> retailer lifecycle", async function () {
    const serialNumber = "SN-001";
    const productId = await supplyChain.deriveProductId(serialNumber);

    await expect(
      supplyChain.registerProduct(
        serialNumber,
        "Smart Sensor",
        "ipfs://metadata/sensor",
        "Factory Warehouse"
      )
    )
      .to.emit(supplyChain, "ProductRegistered")
      .withArgs(productId, serialNumber, manufacturer.address, "Factory Warehouse");

    await supplyChain.updateLocation(productId, "Transit Hub");
    await supplyChain.updateDeliveryStatus(productId, 2);

    await supplyChain.transferProductOwnership(
      productId,
      distributor.address,
      "Shipment to distributor"
    );

    await supplyChain
      .connect(distributor)
      .updateLocation(productId, "Distributor Warehouse");
    await supplyChain
      .connect(distributor)
      .updateDeliveryStatus(productId, 3);
    await supplyChain
      .connect(distributor)
      .transferProductOwnership(productId, retailer.address, "Final transfer");

    const summary = await supplyChain.getProductSummary(productId);
    expect(summary.currentOwner).to.equal(retailer.address);
    expect(summary.latestLocation).to.equal("Distributor Warehouse");

    const verification = await supplyChain.verifyAuthenticity(serialNumber);
    expect(verification.exists).to.equal(true);
    expect(verification.authentic).to.equal(true);

    const audit = await supplyChain.getSupplyChainAudit(productId);
    expect(audit[0].length).to.equal(3);
    expect(audit[1].length).to.equal(3);
    expect(audit[2].length).to.equal(3);
  });

  it("blocks invalid ownership transfer path", async function () {
    const serialNumber = "SN-INVALID-ROUTE";
    const productId = await supplyChain.deriveProductId(serialNumber);

    await supplyChain.registerProduct(
      serialNumber,
      "Medical Unit",
      "ipfs://metadata/unit",
      "Factory"
    );

    await expect(
      supplyChain.transferProductOwnership(
        productId,
        retailer.address,
        "Manufacturer directly to retailer"
      )
    ).to.be.revertedWith("Invalid transfer route");
  });
});
