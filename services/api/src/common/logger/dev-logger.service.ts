import fs from 'node:fs';
import path from 'node:path';
import { Injectable, LoggerService } from '@nestjs/common';

export type DevLogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'VERBOSE';

export interface DevLogEntry {
  timestamp: string;
  level: DevLogLevel;
  context: string;
  message: string;
  meta?: unknown;
}

@Injectable()
export class DevLoggerService implements LoggerService {
  private readonly logDir: string;
  private readonly logFilePath: string;

  constructor() {
    this.logDir = path.resolve(process.cwd(), 'logs');
    this.logFilePath = path.join(this.logDir, 'dev-debug.log');
    this.ensureLogFile();
  }

  getLogFilePath(): string {
    return this.logFilePath;
  }

  private ensureLogFile(): void {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true });
      }
      if (!fs.existsSync(this.logFilePath)) {
        fs.writeFileSync(this.logFilePath, '', 'utf8');
      }
    } catch {
      // Never crash the app if the filesystem is read-only.
    }
  }

  private formatLine(entry: DevLogEntry): string {
    const metaSuffix =
      entry.meta !== undefined
        ? ` | ${this.safeStringify(entry.meta)}`
        : '';
    return `[${entry.timestamp}] [${entry.level}] [${entry.context}] ${entry.message}${metaSuffix}\n`;
  }

  private safeStringify(value: unknown): string {
    if (value instanceof Error) {
      return `${value.name}: ${value.message}${value.stack ? `\n${value.stack}` : ''}`;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  private write(
    level: DevLogLevel,
    message: unknown,
    context?: string,
    meta?: unknown,
  ): void {
    const entry: DevLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      context: context ?? 'App',
      message:
        typeof message === 'string' ? message : this.safeStringify(message),
      meta,
    };
    const line = this.formatLine(entry);

    try {
      this.ensureLogFile();
      fs.appendFileSync(this.logFilePath, line, 'utf8');
    } catch {
      // Swallow file write errors safely.
    }

    if (level === 'ERROR') {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }

  // --- Convenience methods for developer debugging ---

  info(message: unknown, context?: string, meta?: unknown): void {
    this.write('INFO', message, context, meta);
  }

  warn(message: unknown, context?: string, meta?: unknown): void {
    this.write('WARN', message, context, meta);
  }

  error(
    message: unknown,
    trace?: string,
    context?: string,
    meta?: unknown,
  ): void {
    const combinedMeta =
      trace && meta !== undefined
        ? { trace, meta }
        : trace ?? meta;
    this.write('ERROR', message, context, combinedMeta);
  }

  debug(message: unknown, context?: string, meta?: unknown): void {
    this.write('DEBUG', message, context, meta);
  }

  verbose(message: unknown, context?: string, meta?: unknown): void {
    this.write('VERBOSE', message, context, meta);
  }

  // NestJS LoggerService interface compatibility
  log(message: unknown, context?: string): void {
    this.info(message, context);
  }
}
