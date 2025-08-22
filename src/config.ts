import dotenv from 'dotenv';
dotenv.config();

export const PORT = parseInt(process.env.PORT || '3000', 10);
export const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-me';

// Master key for AES-GCM (32 bytes). Preferred: 32-byte base64 in MASTER_KEY_B64
function devFallbackKey(): Uint8Array {
  // Derive 32 bytes from a constant for dev only
  const txt = 'dev-static-master-key-should-be-32-bytes--chng-me';
  return new TextEncoder().encode(txt).slice(0, 32);
}

export function getMasterKey(): Uint8Array {
  const b64 = process.env.MASTER_KEY_B64;
  if (b64) {
    try {
      const raw = Buffer.from(b64, 'base64');
      if (raw.length === 32) return new Uint8Array(raw);
      console.warn('MASTER_KEY_B64 is not 32 bytes; using dev fallback');
    } catch (e) {
      console.warn('Invalid MASTER_KEY_B64; using dev fallback');
    }
  }
  return devFallbackKey();
}

export const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
export const CLINICIAN_USERNAME = process.env.CLINICIAN_USERNAME || 'clinician';
export const CLINICIAN_PASSWORD = process.env.CLINICIAN_PASSWORD || 'clinician123';
