import { CryptoService } from '../src/common/crypto/crypto.service';

describe('CryptoService', () => {
  const crypto = new CryptoService({
    encryptionKeyHex:
      'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    blindIndexKeyHex:
      'f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5',
  });

  it('hashes and verifies passwords using Argon2id (never plain SHA-256)', async () => {
    const hash = await crypto.hashPassword('StrongPass!2026');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(crypto.verifyPassword(hash, 'StrongPass!2026')).resolves.toBe(
      true,
    );
    await expect(crypto.verifyPassword(hash, 'WrongPass!2026')).resolves.toBe(
      false,
    );
  });

  it('encrypts and decrypts fields with AES-256-GCM and unique IVs', () => {
    const plaintext = 'guardian@demo-school-alpha.example';
    const enc1 = crypto.encryptField(plaintext);
    const enc2 = crypto.encryptField(plaintext);

    expect(enc1).not.toBe(enc2);
    expect(enc1).not.toContain(plaintext);
    expect(crypto.decryptField(enc1)).toBe(plaintext);
    expect(crypto.decryptField(enc2)).toBe(plaintext);
  });

  it('rejects tampered AES-256-GCM ciphertexts', () => {
    const encrypted = crypto.encryptField('+15550100000');
    const parts = encrypted.split(':');
    parts[3] = Buffer.from('tampered').toString('base64');
    expect(() => crypto.decryptField(parts.join(':'))).toThrow();
  });

  it('computes deterministic normalized HMAC-SHA-256 blind indexes', () => {
    const a = crypto.computeBlindIndex('  Admin@Example.COM ');
    const b = crypto.computeBlindIndex('admin@example.com');
    const c = crypto.computeBlindIndex('other@example.com');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toHaveLength(64);
  });
});
