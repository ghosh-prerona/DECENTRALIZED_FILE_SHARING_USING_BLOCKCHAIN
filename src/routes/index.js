import { Router } from 'express';
import { register, login, me } from '../controllers/authController.js';
import { uploadFile, updateFile, listFiles, getFile, downloadFile, deleteFile } from '../controllers/fileController.js';
import { shareFile, listAccess, revokeAccess } from '../controllers/shareController.js';
import { myAuditLogs } from '../controllers/auditController.js';
import { propose, list as listGovernance } from '../controllers/governanceController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import { uuidParam } from '../utils/validate.js';

const r = Router();
r.param('id', uuidParam);

// Auth
r.post('/auth/register', register);
r.post('/auth/login', login);
r.get('/auth/me', authenticate, me);

// Files (all routes below require authentication)
r.use('/files', authenticate);
r.get('/files', listFiles);
r.post('/files/upload', upload.single('file'), uploadFile);
r.put('/files/:id', upload.single('file'), updateFile);
r.get('/files/:id/download', downloadFile);
r.get('/files/:id', getFile);
r.delete('/files/:id', deleteFile);
r.post('/files/:id/share', shareFile);
r.get('/files/:id/access', listAccess);
r.delete('/files/:id/access/:userId', revokeAccess);

// Audit
r.get('/audit/me', authenticate, myAuditLogs);

// Governance (admin only)
r.post('/governance/proposals', authenticate, authorize('ADMIN'), propose);
r.get('/governance/proposals', authenticate, authorize('ADMIN'), listGovernance);

export default r;
