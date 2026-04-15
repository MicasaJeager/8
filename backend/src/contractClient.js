const { ethers } = require("ethers");
const { config, assertRuntimeConfig } = require("./config");
const { CONTRACT_ABI } = require("./contractAbi");

const DELIVERY_STATUS = {
  created: 0,
  packed: 1,
  intransit: 2,
  delivered: 3,
  returned: 4
};

let contractInstance;

function getContract() {
  if (contractInstance) {
    return contractInstance;
  }

  assertRuntimeConfig();

  const provider = new ethers.JsonRpcProvider(config.rpcUrl);
  const wallet = new ethers.Wallet(config.privateKey, provider);
  contractInstance = new ethers.Contract(
    config.contractAddress,
    CONTRACT_ABI,
    wallet
  );

  return contractInstance;
}

function normalizeProductId(rawValue) {
  if (!rawValue || typeof rawValue !== "string") {
    throw new Error("Product id or serial number is required");
  }

  const trimmed = rawValue.trim();
  if (ethers.isHexString(trimmed, 32)) {
    return trimmed;
  }

  return ethers.keccak256(ethers.toUtf8Bytes(trimmed));
}

function parseStatusInput(value) {
  if (typeof value === "number") {
    if (value >= 0 && value <= 4) {
      return value;
    }
    throw new Error("Status must be between 0 and 4");
  }

  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    if (Object.hasOwn(DELIVERY_STATUS, key)) {
      return DELIVERY_STATUS[key];
    }
  }

  throw new Error(
    "Invalid status. Use one of: created, packed, intransit, delivered, returned"
  );
}

function toSafeNumber(value) {
  if (typeof value === "bigint") {
    return Number(value);
  }
  return value;
}

module.exports = {
  getContract,
  normalizeProductId,
  parseStatusInput,
  toSafeNumber
};
