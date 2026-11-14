const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v);

/** Express router.param handler: reject malformed UUIDs with 400 instead of a DB error. */
export function uuidParam(req, res, next, value) {
  if (!isUuid(value)) return res.status(400).json({ message: 'Invalid identifier.' });
  next();
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
