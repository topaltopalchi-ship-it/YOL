export function parseSessionLimit(value) {
  const limit = Number(value || 100);
  return Number.isInteger(limit) && limit >= 1 && limit <= 200 ? limit : null;
}

export function parseSessionCursor(value) {
  if (!value) return null;
  const separator = value.indexOf("~");
  if (separator <= 0 || separator === value.length - 1) return null;

  let id;
  try {
    id = decodeURIComponent(value.slice(separator + 1));
  } catch {
    return null;
  }

  const receivedAt = value.slice(0, separator);
  if (!Number.isFinite(new Date(receivedAt).getTime()) || !id || id.length > 128) {
    return null;
  }

  // Keep the original timestamp text intact: PostgreSQL may return microseconds,
  // while JavaScript Date only preserves milliseconds.
  return { receivedAt, id };
}

export function formatSessionCursor(receivedAt, id) {
  return String(receivedAt) + "~" + encodeURIComponent(String(id));
}
