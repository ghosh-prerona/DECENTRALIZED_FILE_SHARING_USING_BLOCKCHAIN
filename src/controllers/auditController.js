import { AuditLog } from '../models/index.js';

export async function myAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.findAll({ where: { userId: req.user.id }, order: [['createdAt', 'DESC']], limit: 100 });
    res.json({ logs });
  } catch (e) { next(e); }
}
