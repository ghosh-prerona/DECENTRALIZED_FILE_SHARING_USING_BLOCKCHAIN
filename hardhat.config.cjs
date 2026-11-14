// Hardhat 2 is CommonJS-first; this file is .cjs because package.json is "type": "module".
require('@nomicfoundation/hardhat-toolbox');

module.exports = {
  solidity: { version: '0.8.24', settings: { optimizer: { enabled: true, runs: 200 } } },
  paths: { tests: './contracts-test' },
  networks: {
    localhost: { url: process.env.HARDHAT_RPC_URL || 'http://127.0.0.1:8545' }
  }
};
