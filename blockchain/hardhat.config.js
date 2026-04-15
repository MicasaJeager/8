require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const RPC_URL = process.env.RPC_URL || "";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.24",
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545"
    },
    ...(RPC_URL && PRIVATE_KEY
      ? {
          sepolia: {
            url: RPC_URL,
            accounts: [PRIVATE_KEY]
          }
        }
      : {})
  }
};
