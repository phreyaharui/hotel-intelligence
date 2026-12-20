'use strict';
// Use before HTML escaping. Keep the original URL for signed and encoded links.
function sourceAddress(value) {
  if (typeof value !== 'string' || !/^https:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(value) ||
      /[\u0000-\u001f\u007f\\]/.test(value)) return '';
  try {
    const u = new URL(value);
    if (u.protocol === 'https:' && !u.username && !u.password && !u.port &&
        /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return value;
  } catch {}
  return '';
}
