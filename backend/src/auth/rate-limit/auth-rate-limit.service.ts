import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import {
  AuthRateLimitDecision,
  AuthRateLimitKeyType,
} from './auth-rate-limit.types';

type RateLimitBucket = {
  count: number;
  resetAtMs: number;
};

type ConsumeRateLimitInput = {
  scope: string;
  keyType: AuthRateLimitKeyType;
  keyValue: string;
  limit: number;
  windowSeconds: number;
};

@Injectable()
export class AuthRateLimitService {
  private readonly buckets = new Map<string, RateLimitBucket>();

  consume(input: ConsumeRateLimitInput): AuthRateLimitDecision {
    const nowMs = Date.now();
    const windowMs = input.windowSeconds * 1000;
    const bucketKey = this.createBucketKey(input);

    this.pruneExpiredBuckets(nowMs);

    const bucket = this.getActiveBucket(bucketKey, nowMs, windowMs);
    bucket.count += 1;
    this.buckets.set(bucketKey, bucket);

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((bucket.resetAtMs - nowMs) / 1000),
    );

    return {
      allowed: bucket.count <= input.limit,
      keyType: input.keyType,
      limit: input.limit,
      windowSeconds: input.windowSeconds,
      attemptCount: bucket.count,
      retryAfterSeconds,
    };
  }

  private getActiveBucket(
    bucketKey: string,
    nowMs: number,
    windowMs: number,
  ): RateLimitBucket {
    const bucket = this.buckets.get(bucketKey);

    if (!bucket || bucket.resetAtMs <= nowMs) {
      return {
        count: 0,
        resetAtMs: nowMs + windowMs,
      };
    }

    return bucket;
  }

  private pruneExpiredBuckets(nowMs: number): void {
    for (const [bucketKey, bucket] of this.buckets.entries()) {
      if (bucket.resetAtMs <= nowMs) {
        this.buckets.delete(bucketKey);
      }
    }
  }

  private createBucketKey(input: ConsumeRateLimitInput): string {
    const hashedKeyValue = createHash('sha256')
      .update(input.keyValue)
      .digest('hex');

    return [input.scope, input.keyType, hashedKeyValue].join(':');
  }
}

