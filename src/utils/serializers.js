/**
 * Public API representations. Internal storage/encryption fields
 * (keyRef, IV, auth tag, storageKey...) must never leave the server.
 */
const FILE_FIELDS = [
  'id', 'originalName', 'mimeType', 'size', 'cid', 'storageProvider',
  'encryptionAlgorithm', 'contentHash', 'status', 'UserId', 'createdAt', 'updatedAt'
];

export function publicFile(file) {
  if (!file) return null;
  const j = typeof file.toJSON === 'function' ? file.toJSON() : file;
  const out = {};
  for (const k of FILE_FIELDS) if (j[k] !== undefined) out[k] = j[k];
  if (out.size !== undefined && out.size !== null) out.size = Number(out.size);
  // Present on files loaded through the sharing association
  if (j.Permission?.permission) out.permission = j.Permission.permission;
  return out;
}

export const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
