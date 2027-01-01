/**
 * Local Browser Passcode Gate using Web Crypto PBKDF2-SHA256 + random salt.
 * Zero hardcoded secrets, zero server storage, zero paid services.
 * Only the salted PBKDF2 hash is stored in localStorage so the device stays locked.
 */

const STORAGE_KEY = 'stepcalc_lock_v1';
const ITERATIONS = 120000;

function bufToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBuf(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function deriveHash(passcode, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passcode), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return bufToHex(bits);
}

export function isPasscodeConfigured() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && parsed.hash && parsed.salt);
  } catch {
    return false;
  }
}

export async function setupPasscode(passcode) {
  const clean = String(passcode || '').trim();
  if (clean.length < 4) {
    throw new Error('Passcode must be at least 4 characters.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriveHash(clean, salt);
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      salt: bufToHex(salt),
      hash,
      createdAt: new Date().toISOString(),
    })
  );
  return true;
}

export async function verifyPasscode(passcode) {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return false;
  const { salt, hash } = JSON.parse(raw);
  const candidate = await deriveHash(String(passcode || '').trim(), hexToBuf(salt));
  // Constant-time compare
  if (candidate.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ hash.charCodeAt(i);
  }
  return diff === 0;
}

export async function changePasscode(currentPasscode, newPasscode) {
  const ok = await verifyPasscode(currentPasscode);
  if (!ok) {
    throw new Error('Current passcode is incorrect.');
  }
  await setupPasscode(newPasscode);
  return true;
}

export function resetPasscodeLock() {
  localStorage.removeItem(STORAGE_KEY);
}
