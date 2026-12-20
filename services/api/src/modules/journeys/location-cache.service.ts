import { Injectable, Optional } from '@nestjs/common';

export interface CachedLocationSample {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  recordedAt: Date;
  expiresAtMs: number;
}

/**
 * Ephemeral latest-location store with explicit TTL.
 * Enforces the safety invariant that ended/cancelled journeys purge cached
 * coordinates immediately and expired entries are never returned as live.
 */
@Injectable()
export class LocationCacheService {
  private readonly store = new Map<string, CachedLocationSample>();
  private readonly defaultTtlMs: number;

  constructor(@Optional() defaultTtlMs = 120_000) {
    this.defaultTtlMs = defaultTtlMs;
  }

  set(
    journeyId: string,
    sample: Omit<CachedLocationSample, 'expiresAtMs'>,
    ttlMs = this.defaultTtlMs,
    nowMs = Date.now(),
  ): void {
    this.store.set(journeyId, {
      ...sample,
      expiresAtMs: nowMs + ttlMs,
    });
  }

  get(journeyId: string, nowMs = Date.now()): CachedLocationSample | null {
    const entry = this.store.get(journeyId);
    if (!entry) return null;
    if (entry.expiresAtMs <= nowMs) {
      this.store.delete(journeyId);
      return null;
    }
    return entry;
  }

  clear(journeyId: string): void {
    this.store.delete(journeyId);
  }
}
