const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
  path: process.env.DOTENV_CONFIG_PATH || path.resolve(__dirname, "..", ".env")
});

const config = {
  port: Number(process.env.PORT || 4000),
  rpcUrl: process.env.RPC_URL || "http://127.0.0.1:8545",
  contractAddress: process.env.CONTRACT_ADDRESS || "",
  privateKey: process.env.PRIVATE_KEY || "",
  corsOrigin: process.env.CORS_ORIGIN || "*"
};

function assertRuntimeConfig() {
  if (!config.contractAddress) {
    throw new Error("CONTRACT_ADDRESS is missing in backend/.env");
  }
  if (!config.privateKey) {
    throw new Error("PRIVATE_KEY is missing in backend/.env");
  }
}

module.exports = {
  config,
  assertRuntimeConfig
};
