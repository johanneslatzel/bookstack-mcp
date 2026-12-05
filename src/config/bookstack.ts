import {
    DEFAULT_CACHE_MAX_PAGE_DETAILS,
    DEFAULT_CACHE_TTL_MS,
    DEFAULT_CONCURRENCY,
    DEFAULT_MAX_RETRIES,
    DEFAULT_RETRY_BASE_DELAY_MS,
    DEFAULT_RETRY_MAX_DELAY_MS,
    DEFAULT_TIMEOUT_MS,
} from '@johannes.latzel/bookstack-client';
import type { BookstackConfig } from '@johannes.latzel/bookstack-client';
import { isRecord, nonNegativeInt, positiveInt, trimmedString } from '../lib/parse.js';

/** Default BookStack client settings. The base URL must be configured by the user. */
export function defaultBookstackConfig(): BookstackConfig {
    return {
        baseUrl: '',
        tokenId: '',
        tokenSecret: '',
        timeoutMs: DEFAULT_TIMEOUT_MS,
        maxRetries: DEFAULT_MAX_RETRIES,
        retryBaseDelayMs: DEFAULT_RETRY_BASE_DELAY_MS,
        retryMaxDelayMs: DEFAULT_RETRY_MAX_DELAY_MS,
        concurrency: DEFAULT_CONCURRENCY,
        cacheTtlMs: DEFAULT_CACHE_TTL_MS,
        cacheMaxPageDetails: DEFAULT_CACHE_MAX_PAGE_DETAILS,
    };
}

/** Trims a BookStack base URL and removes trailing slashes. */
export function normalizeBaseUrl(value: string): string {
    return value.trim().replace(/\/+$/, '');
}

/** Sanitizes the `bookstack` config section. */
export function sanitizeBookstackConfig(parsed: unknown): BookstackConfig {
    const defaults = defaultBookstackConfig();
    if (!isRecord(parsed)) return defaults;
    return {
        baseUrl: normalizeBaseUrl(trimmedString(parsed['baseUrl']) ?? defaults.baseUrl),
        tokenId: trimmedString(parsed['tokenId']) ?? defaults.tokenId,
        tokenSecret: trimmedString(parsed['tokenSecret']) ?? defaults.tokenSecret,
        timeoutMs: positiveInt(parsed['timeoutMs']) ?? defaults.timeoutMs,
        maxRetries: positiveInt(parsed['maxRetries']) ?? defaults.maxRetries,
        retryBaseDelayMs: positiveInt(parsed['retryBaseDelayMs']) ?? defaults.retryBaseDelayMs,
        retryMaxDelayMs: positiveInt(parsed['retryMaxDelayMs']) ?? defaults.retryMaxDelayMs,
        concurrency: positiveInt(parsed['concurrency']) ?? defaults.concurrency,
        cacheTtlMs: nonNegativeInt(parsed['cacheTtlMs']) ?? defaults.cacheTtlMs,
        cacheMaxPageDetails:
            nonNegativeInt(parsed['cacheMaxPageDetails']) ?? defaults.cacheMaxPageDetails,
    };
}
