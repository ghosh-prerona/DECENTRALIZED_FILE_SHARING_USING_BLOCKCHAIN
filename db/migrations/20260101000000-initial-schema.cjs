'use strict';
/**
 * Initial schema. Mirrors src/models/index.js exactly (table + column names,
 * ENUM type names `enum_<table>_<column>`, FK column names).
 */
module.exports = {
  async up(qi, Sequelize) {
    const T = Sequelize;
    const uuidPk = { type: T.UUID, primaryKey: true, allowNull: false, defaultValue: T.literal('gen_random_uuid()') };
    const ts = {
      createdAt: { type: T.DATE, allowNull: false, defaultValue: T.literal('NOW()') },
      updatedAt: { type: T.DATE, allowNull: false, defaultValue: T.literal('NOW()') }
    };

    await qi.createTable('users', {
      id: uuidPk,
      name: { type: T.STRING, allowNull: false },
      email: { type: T.STRING, allowNull: false, unique: true },
      passwordHash: { type: T.STRING, allowNull: false },
      role: { type: T.ENUM('USER', 'ADMIN'), allowNull: false, defaultValue: 'USER' },
      ...ts
    });

    await qi.createTable('files', {
      id: uuidPk,
      originalName: { type: T.STRING, allowNull: false },
      storedName: { type: T.TEXT, allowNull: false },
      mimeType: T.STRING,
      size: { type: T.BIGINT, allowNull: false },
      storageKey: { type: T.TEXT, allowNull: false },
      cid: T.STRING,
      storageProvider: { type: T.STRING, defaultValue: 'local' },
      encryptionAlgorithm: { type: T.STRING, defaultValue: 'AES-256-GCM' },
      encryptionIv: T.TEXT,
      encryptionAuthTag: T.TEXT,
      keyRef: T.TEXT,
      keyProvider: T.STRING,
      contentHash: T.STRING,
      status: { type: T.ENUM('ACTIVE', 'DELETED'), allowNull: false, defaultValue: 'ACTIVE' },
      UserId: { type: T.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      ...ts
    });
    await qi.addIndex('files', ['UserId', 'status']);

    await qi.createTable('permissions', {
      id: uuidPk,
      permission: { type: T.ENUM('READ', 'WRITE'), allowNull: false, defaultValue: 'READ' },
      UserId: { type: T.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      FileId: { type: T.UUID, allowNull: false, references: { model: 'files', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      ...ts
    });
    await qi.addIndex('permissions', ['FileId', 'UserId'], { unique: true, name: 'permissions_file_id_user_id' });

    await qi.createTable('audit_logs', {
      id: uuidPk,
      action: { type: T.STRING, allowNull: false },
      details: { type: T.JSONB, defaultValue: {} },
      blockchainEventHash: T.STRING,
      blockchainTxHash: T.STRING,
      blockchainBlockNumber: T.BIGINT,
      userId: { type: T.UUID, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      fileId: { type: T.UUID, references: { model: 'files', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      createdAt: ts.createdAt
    });
    await qi.addIndex('audit_logs', ['userId', 'createdAt']);

    await qi.createTable('blockchain_jobs', {
      id: uuidPk,
      payload: { type: T.JSONB, allowNull: false },
      status: { type: T.ENUM('PENDING', 'PROCESSING', 'CONFIRMED', 'FAILED'), allowNull: false, defaultValue: 'PENDING' },
      attempts: { type: T.INTEGER, defaultValue: 0 },
      maxAttempts: { type: T.INTEGER, defaultValue: 5 },
      nextAttemptAt: { type: T.DATE, defaultValue: T.literal('NOW()') },
      lastError: T.TEXT,
      eventHash: T.STRING,
      txHash: T.STRING,
      blockNumber: T.BIGINT,
      confirmedAt: T.DATE,
      AuditLogId: { type: T.UUID, references: { model: 'audit_logs', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      ...ts
    });
    await qi.addIndex('blockchain_jobs', ['status', 'nextAttemptAt']);

    await qi.createTable('governance_actions', {
      id: uuidPk,
      actionType: { type: T.STRING, allowNull: false },
      target: T.STRING,
      data: T.TEXT,
      value: { type: T.STRING, defaultValue: '0' },
      status: { type: T.ENUM('DRAFT', 'PROPOSED', 'EXECUTED', 'FAILED'), allowNull: false, defaultValue: 'DRAFT' },
      safeTxHash: T.STRING,
      proposalUrl: T.STRING,
      lastError: T.TEXT,
      UserId: { type: T.UUID, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      ...ts
    });
  },

  async down(qi) {
    for (const t of ['governance_actions', 'blockchain_jobs', 'audit_logs', 'permissions', 'files', 'users']) {
      await qi.dropTable(t);
    }
    for (const e of [
      'enum_governance_actions_status', 'enum_blockchain_jobs_status',
      'enum_permissions_permission', 'enum_files_status', 'enum_users_role'
    ]) {
      await qi.sequelize.query(`DROP TYPE IF EXISTS "${e}";`);
    }
  }
};
