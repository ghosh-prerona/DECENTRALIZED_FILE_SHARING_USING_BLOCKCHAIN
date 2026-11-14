import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const uuidPk = { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true };

export const User = sequelize.define('User', {
  id: uuidPk,
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('USER', 'ADMIN'), defaultValue: 'USER' }
}, { tableName: 'users' });

export const File = sequelize.define('File', {
  id: uuidPk,
  originalName: { type: DataTypes.STRING, allowNull: false },
  storedName: { type: DataTypes.TEXT, allowNull: false },
  mimeType: DataTypes.STRING,
  size: { type: DataTypes.BIGINT, allowNull: false },
  storageKey: { type: DataTypes.TEXT, allowNull: false },
  cid: DataTypes.STRING,
  storageProvider: { type: DataTypes.STRING, defaultValue: 'local' },
  encryptionAlgorithm: { type: DataTypes.STRING, defaultValue: 'AES-256-GCM' },
  encryptionIv: DataTypes.TEXT,
  encryptionAuthTag: DataTypes.TEXT,
  keyRef: DataTypes.TEXT, // wrapped data key (AWS KMS blobs exceed 255 chars)
  keyProvider: DataTypes.STRING,
  contentHash: DataTypes.STRING,
  status: { type: DataTypes.ENUM('ACTIVE', 'DELETED'), defaultValue: 'ACTIVE' }
}, { tableName: 'files' });

export const Permission = sequelize.define('Permission', {
  id: uuidPk,
  permission: { type: DataTypes.ENUM('READ', 'WRITE'), defaultValue: 'READ' }
}, { tableName: 'permissions', indexes: [{ unique: true, fields: ['FileId', 'UserId'] }] });

export const AuditLog = sequelize.define('AuditLog', {
  id: uuidPk,
  action: { type: DataTypes.STRING, allowNull: false },
  details: { type: DataTypes.JSONB, defaultValue: {} },
  blockchainEventHash: DataTypes.STRING,
  blockchainTxHash: DataTypes.STRING,
  blockchainBlockNumber: DataTypes.BIGINT
}, { tableName: 'audit_logs', updatedAt: false });

export const BlockchainJob = sequelize.define('BlockchainJob', {
  id: uuidPk,
  payload: { type: DataTypes.JSONB, allowNull: false },
  status: { type: DataTypes.ENUM('PENDING', 'PROCESSING', 'CONFIRMED', 'FAILED'), defaultValue: 'PENDING' },
  attempts: { type: DataTypes.INTEGER, defaultValue: 0 },
  maxAttempts: { type: DataTypes.INTEGER, defaultValue: 5 },
  nextAttemptAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  lastError: DataTypes.TEXT,
  eventHash: DataTypes.STRING,
  txHash: DataTypes.STRING,
  blockNumber: DataTypes.BIGINT,
  confirmedAt: DataTypes.DATE
}, { tableName: 'blockchain_jobs' });

export const GovernanceAction = sequelize.define('GovernanceAction', {
  id: uuidPk,
  actionType: { type: DataTypes.STRING, allowNull: false },
  target: DataTypes.STRING,
  data: DataTypes.TEXT,
  value: { type: DataTypes.STRING, defaultValue: '0' },
  status: { type: DataTypes.ENUM('DRAFT', 'PROPOSED', 'EXECUTED', 'FAILED'), defaultValue: 'DRAFT' },
  safeTxHash: DataTypes.STRING,
  proposalUrl: DataTypes.STRING,
  lastError: DataTypes.TEXT
}, { tableName: 'governance_actions' });

// Associations
User.hasMany(File, { foreignKey: 'UserId', onDelete: 'CASCADE' });
File.belongsTo(User, { as: 'owner', foreignKey: 'UserId' });
Permission.belongsTo(User, { foreignKey: 'UserId' });
User.hasMany(Permission, { foreignKey: 'UserId' });
Permission.belongsTo(File, { foreignKey: 'FileId' });
File.hasMany(Permission, { foreignKey: 'FileId' });
File.belongsToMany(User, { through: Permission, as: 'sharedWith', foreignKey: 'FileId', otherKey: 'UserId' });
User.belongsToMany(File, { through: Permission, as: 'sharedFiles', foreignKey: 'UserId', otherKey: 'FileId' });
User.hasMany(AuditLog, { foreignKey: 'userId', onDelete: 'SET NULL' });
File.hasMany(AuditLog, { foreignKey: 'fileId', onDelete: 'SET NULL' });
AuditLog.hasOne(BlockchainJob, { foreignKey: 'AuditLogId', onDelete: 'CASCADE' });
BlockchainJob.belongsTo(AuditLog);
User.hasMany(GovernanceAction, { foreignKey: 'UserId', onDelete: 'SET NULL' });
GovernanceAction.belongsTo(User);
