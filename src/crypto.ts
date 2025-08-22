import crypto from 'crypto';
import { getMasterKey } from './config.js';

export type EncryptedPayload = string; // base64 of salt(16) | iv(12) | tag(16) | ciphertext

export async function encryptJSON(data: unknown): Promise<EncryptedPayload> {
  return encryptBytes(Buffer.from(JSON.stringify(data), 'utf8'));
}

export async function decryptJSON<T>(payloadB64: EncryptedPayload): Promise<T | null> {
  try {
    const buf = await decryptBytes(payloadB64);
    return JSON.parse(buf.toString('utf8')) as T;
  } catch {
    return null;
  }
}

export async function encryptBytes(plaintext: Buffer): Promise<EncryptedPayload> {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = await deriveKey(getMasterKey(), salt);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const combined = Buffer.concat([salt, iv, tag, ciphertext]);
  return combined.toString('base64');
}

export async function decryptBytes(payloadB64: EncryptedPayload): Promise<Buffer> {
  const buf = Buffer.from(payloadB64, 'base64');
  const salt = buf.subarray(0, 16);
  const iv = buf.subarray(16, 28);
  const tag = buf.subarray(28, 44);
  const ciphertext = buf.subarray(44);
  const key = await deriveKey(getMasterKey(), salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

async function deriveKey(masterKey: Uint8Array, salt: Uint8Array): Promise<Buffer> {
  return await new Promise((resolve, reject) => {
    crypto.pbkdf2(masterKey, salt, 250_000, 32, 'sha256', (err, derived) => {
      if (err) reject(err);
      else resolve(derived);
    });
  });
}
