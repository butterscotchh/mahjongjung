export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

export function maskPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length <= 4) return '****';
  const local = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
  const start = local.slice(0, Math.min(4, local.length - 2));
  const end = local.slice(-2);
  return `${start}****${end}`;
}

export function maskEmail(raw) {
  const email = normalizeEmail(raw);
  const [name, domain] = email.split('@');
  if (!name || !domain) return '****';
  const visible = name.slice(0, Math.min(2, name.length));
  return `${visible}**@${domain}`;
}

export async function buildPlayerKey(contactType, rawValue) {
  if (contactType === 'phone') {
    const normalized = normalizePhone(rawValue);
    return `p_${normalized}`;
  }

  const normalized = normalizeEmail(rawValue);
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
  return `e_${hashHex}`;
}

export function buildMaskedContact(contactType, rawValue) {
  return contactType === 'phone' ? maskPhone(rawValue) : maskEmail(rawValue);
}
