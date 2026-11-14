const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('FileEventRegistry', () => {
  let registry, owner, recorder, other;
  const h = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));

  beforeEach(async () => {
    [owner, recorder, other] = await ethers.getSigners();
    const F = await ethers.getContractFactory('FileEventRegistry');
    registry = await F.deploy(owner.address);
    await registry.waitForDeployment();
  });

  it('records an event once and emits FileEventRecorded', async () => {
    await expect(registry.recordEvent(h('e1'), h('f1'), h('UPLOAD'), h('u1'), 1700000000))
      .to.emit(registry, 'FileEventRecorded');
    expect(await registry.recorded(h('e1'))).to.equal(true);
  });

  it('rejects duplicate events', async () => {
    await registry.recordEvent(h('e1'), h('f1'), h('UPLOAD'), h('u1'), 1);
    await expect(registry.recordEvent(h('e1'), h('f1'), h('UPLOAD'), h('u1'), 1))
      .to.be.revertedWithCustomError(registry, 'AlreadyRecorded');
  });

  it('only authorised recorders can write', async () => {
    await expect(registry.connect(other).recordEvent(h('e2'), h('f'), h('t'), h('a'), 1))
      .to.be.revertedWithCustomError(registry, 'NotRecorder');
    await registry.setRecorder(recorder.address, true);
    await registry.connect(recorder).recordEvent(h('e2'), h('f'), h('t'), h('a'), 1);
    expect(await registry.recorded(h('e2'))).to.equal(true);
  });

  it('only the owner can manage recorders and transfer ownership', async () => {
    await expect(registry.connect(other).setRecorder(other.address, true))
      .to.be.revertedWithCustomError(registry, 'NotOwner');
    await registry.transferOwnership(other.address);
    expect(await registry.owner()).to.equal(other.address);
  });

  it('rejects the zero address', async () => {
    const F = await ethers.getContractFactory('FileEventRegistry');
    await expect(F.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(F, 'ZeroAddress');
  });
});
