import net from 'node:net';
import { Injectable } from '@nestjs/common';

/**
 * Lightweight zero-dependency Redis cache client (RESP2 over TCP).
 * Gracefully degrades to no-op if Redis is unavailable so unit tests and
 * degraded environments never crash.
 */
@Injectable()
export class RedisCacheService {
  private readonly host: string;
  private readonly port: number;
  private readonly enabled: boolean;

  constructor() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    this.enabled =
      process.env.NODE_ENV !== 'test' &&
      process.env.DISABLE_REDIS !== 'true';
    try {
      const parsed = new URL(url);
      this.host = parsed.hostname || '127.0.0.1';
      this.port = Number(parsed.port || 6379);
    } catch {
      this.host = '127.0.0.1';
      this.port = 6379;
    }
  }

  private encodeCommand(args: string[]): string {
    let out = `*${args.length}\r\n`;
    for (const arg of args) {
      const byteLen = Buffer.byteLength(arg, 'utf8');
      out += `$${byteLen}\r\n${arg}\r\n`;
    }
    return out;
  }

  private sendCommand(args: string[], timeoutMs = 800): Promise<string | null> {
    if (!this.enabled) return Promise.resolve(null);
    return new Promise((resolve) => {
      let settled = false;
      let buffer = '';
      const socket = net.createConnection({ host: this.host, port: this.port });

      const finish = (value: string | null) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(value);
      };

      socket.setTimeout(timeoutMs);
      socket.on('timeout', () => finish(null));
      socket.on('error', () => finish(null));
      socket.on('connect', () => {
        socket.write(this.encodeCommand(args));
      });
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        if (buffer.includes('\r\n')) {
          // Simple/integer/error/null responses
          if (
            buffer.startsWith('+') ||
            buffer.startsWith(':') ||
            buffer.startsWith('-') ||
            buffer.startsWith('$-1')
          ) {
            return finish(buffer);
          }
          // Bulk string response: $<len>\r\n<payload>\r\n
          if (buffer.startsWith('$')) {
            const firstBreak = buffer.indexOf('\r\n');
            const len = Number(buffer.slice(1, firstBreak));
            const payloadStart = firstBreak + 2;
            if (buffer.length >= payloadStart + len + 2) {
              return finish(buffer.slice(payloadStart, payloadStart + len));
            }
          }
        }
      });
    });
  }

  async ping(): Promise<boolean> {
    const res = await this.sendCommand(['PING']);
    return res !== null && res.startsWith('+PONG');
  }

  async get(key: string): Promise<string | null> {
    const res = await this.sendCommand(['GET', key]);
    if (res === null || res.startsWith('$-1') || res.startsWith('-')) {
      return null;
    }
    return res;
  }

  async setEx(key: string, ttlSeconds: number, value: string): Promise<void> {
    const ttl = Math.max(1, Math.floor(ttlSeconds));
    await this.sendCommand(['SET', key, value, 'EX', String(ttl)]);
  }

  async del(key: string): Promise<void> {
    await this.sendCommand(['DEL', key]);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson(key: string, ttlSeconds: number, value: unknown): Promise<void> {
    await this.setEx(key, ttlSeconds, JSON.stringify(value));
  }
}
