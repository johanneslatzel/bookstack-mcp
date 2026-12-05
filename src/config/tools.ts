import { DEFAULT_MAX_CHARS, DEFAULT_MAX_EXPORT_CHARS } from '@johannes.latzel/llm-chat-bookstack';
import type { BookstackToolConfig } from '@johannes.latzel/llm-chat-bookstack';
import { isRecord, positiveInt } from '../lib/parse.js';

/** Default tool settings. */
export function defaultBookstackToolConfig(): BookstackToolConfig {
    return {
        maxChars: DEFAULT_MAX_CHARS,
        maxExportChars: DEFAULT_MAX_EXPORT_CHARS,
    };
}

/** Sanitizes the `bookstackTools` config section. */
export function sanitizeBookstackToolConfig(
    parsed: unknown,
    legacyMaxChars?: number,
): BookstackToolConfig {
    const defaults = defaultBookstackToolConfig();
    const raw = isRecord(parsed) ? parsed : {};
    return {
        maxChars: positiveInt(raw['maxChars']) ?? legacyMaxChars ?? defaults.maxChars,
        maxExportChars: positiveInt(raw['maxExportChars']) ?? defaults.maxExportChars,
    };
}
