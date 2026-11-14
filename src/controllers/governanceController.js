import { ethers } from 'ethers';
import { createGovernanceProposal } from '../services/governanceService.js';
import { GovernanceAction } from '../models/index.js';

export async function propose(req, res, next) {
  try {
    const { action, target, value = '0', data = '0x', metadata = {} } = req.body || {};
    if (!action || !target) return res.status(400).json({ message: 'action and target are required.' });
    if (typeof action !== 'string' || action.length > 100) return res.status(400).json({ message: 'action must be a string of at most 100 characters.' });
    if (!ethers.isAddress(target)) return res.status(400).json({ message: 'target must be a valid Ethereum address.' });
    if (!/^\d+$/.test(String(value))) return res.status(400).json({ message: 'value must be a non-negative integer (wei) string.' });
    if (!ethers.isHexString(data)) return res.status(400).json({ message: 'data must be a 0x-prefixed hex string.' });

    const result = await createGovernanceProposal({ action, target, value, data, metadata, userId: req.user.id });
    res.status(201).json(result);
  } catch (e) { next(e); }
}

export async function list(req, res, next) {
  try {
    res.json({ actions: await GovernanceAction.findAll({ order: [['createdAt', 'DESC']], limit: 100 }) });
  } catch (e) { next(e); }
}
