import { Injectable, Optional } from '@nestjs/common';
import * as argon2 from 'argon2';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from 'node:crypto';

const AES_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

@Injectable()
export class CryptoService {
  private readonly encryptionKey: Buffer;
  private readonly blindIndexKey: Buffer;

  constructor(
    @Optional()
    options?: {
      encryptionKeyHex?: string;
      blindIndexKeyHex?: string;
    },
  ) {
    const encHex =
      options?.encryptionKeyHex ??
      process.env.FIELD_ENCRYPTION_KEY_HEX ??
      '0000000000000000000000000000000000000000000000000000000000000000';
    const blindHex =
      options?.blindIndexKeyHex ??
      process.env.BLIND_INDEX_KEY_HEX ??
      '1111111111111111111111111111111111111111111111111111111111111111';

    if (process.env.NODE_ENV === 'production') {
      if (!process.env.FIELD_ENCRYPTION_KEY_HEX || !process.env.BLIND_INDEX_KEY_HEX) {
        throw new Error(
          'FIELD_ENCRYPTION_KEY_HEX and BLIND_INDEX_KEY_HEX must be set in production.',
        );
      }
    }

    this.encryptionKey = Buffer.from(encHex, 'hex');
    this.blindIndexKey = Buffer.from(blindHex, 'hex');

    if (this.encryptionKey.length !== 32) {
      throw new Error('FIELD_ENCRYPTION_KEY_HEX must decode to exactly 32 bytes (AES-256).');
    }
    if (this.blindIndexKey.length !== 32) {
      throw new Error('BLIND_INDEX_KEY_HEX must decode to exactly 32 bytes (HMAC-SHA-256).');
    }
  }

  /**
   * Hash password with Argon2id (never plain SHA-256).
   */
  async hashPassword(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
  }

  async verifyPassword(hash: string, plainPassword: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plainPassword);
    } catch {
      return false;
    }
  }

  /**
   * Authenticated application-layer encryption (AES-256-GCM) with random 96-bit IV.
   * Output format: v1:<iv_b64>:<tag_b64>:<ciphertext_b64>
   */
  encryptField(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH_BYTES);
    const cipher = createCipheriv(AES_ALGORITHM, this.encryptionKey, iv, {
      authTagLength: AUTH_TAG_LENGTH_BYTES,
    });
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return [
      'v1',
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64'),
    ].join(':');
  }

  decryptField(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== 'v1') {
      throw new Error('Invalid encrypted field format.');
    }
    const iv = Buffer.from(parts[1], 'base64');
    const authTag = Buffer.from(parts[2], 'base64');
    const ciphertext = Buffer.from(parts[3], 'base64');

    const decipher = createDecipheriv(AES_ALGORITHM, this.encryptionKey, iv, {
      authTagLength: AUTH_TAG_LENGTH_BYTES,
    });
    decipher.setAuthTag(authTag);

    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString('utf8');
  }

  /**
   * Keyed HMAC-SHA-256 blind index for exact-match lookups of encrypted values
   * (e.g. normalized email addresses). Never use unkeyed SHA-256 for PII lookup.
   */
  computeBlindIndex(value: string): string {
    const normalized = value.trim().toLowerCase();
    return createHmac('sha256', this.blindIndexKey)
      .update(normalized, 'utf8')
      .digest('hex');
  }

  /**
   * Generate a cryptographically random opaque refresh token.
   */
  generateOpaqueToken(bytes = 48): string {
    return randomBytes(bytes).toString('base64url');
  }

  /**
   * SHA-256 integrity digest for high-entropy random session tokens only.
   */
  hashToken(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }
}
