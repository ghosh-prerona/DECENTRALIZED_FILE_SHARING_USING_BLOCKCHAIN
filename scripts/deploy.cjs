const hre = require('hardhat');

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const Factory = await hre.ethers.getContractFactory('FileEventRegistry');
  const registry = await Factory.deploy(deployer.address);
  await registry.waitForDeployment();
  const address = await registry.getAddress();
  console.log('FileEventRegistry deployed');
  console.log('  owner / initial recorder:', deployer.address);
  console.log('\nAdd to .env (use the matching private key of the recorder account):');
  console.log(`BLOCKCHAIN_CONTRACT_ADDRESS=${address}`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
