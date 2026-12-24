import { Injectable, Optional } from '@nestjs/common';
import { RedisCacheService } from '../../common/redis/redis-cache.service';

export interface CachedLocationSample {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  recordedAt: Date;
  expiresAtMs: number;
}

/**
 * Ephemeral latest-location store with explicit TTL backed by Redis (when
 * available) plus in-process fallback so tests work without Redis.
 * Ended/cancelled journeys purge cached coordinates immediately.
 */
@Injectable()
export class LocationCacheService {
  private readonly store = new Map<string, CachedLocationSample>();
  private readonly defaultTtlMs: number;

  constructor(
    @Optional() defaultTtlMs = 120_000,
    @Optional() private readonly redis?: RedisCacheService,
  ) {
    this.defaultTtlMs = defaultTtlMs;
  }

  set(
    journeyId: string,
    sample: Omit<CachedLocationSample, 'expiresAtMs'>,
    ttlMs = this.defaultTtlMs,
    nowMs = Date.now(),
  ): void {
    const entry: CachedLocationSample = {
      ...sample,
      expiresAtMs: nowMs + ttlMs,
    };
    this.store.set(journeyId, entry);
    void this.redis?.setJson(
      `loc:${journeyId}`,
      Math.max(1, Math.ceil(ttlMs / 1000)),
      {
        ...entry,
        recordedAt: entry.recordedAt.toISOString(),
      },
    );
  }

  get(journeyId: string, nowMs = Date.now()): CachedLocationSample | null {
    const entry = this.store.get(journeyId);
    if (!entry) return null;
    if (entry.expiresAtMs <= nowMs) {
      this.store.delete(journeyId);
      void this.redis?.del(`loc:${journeyId}`);
      return null;
    }
    return entry;
  }

  clear(journeyId: string): void {
    this.store.delete(journeyId);
    void this.redis?.del(`loc:${journeyId}`);
  }
}
