/** Shared parsing primitives for the configuration sanitizers. */

/** Narrows a value to a non-null, non-array record. */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Parses a positive integer, or returns `undefined` for anything else. */
export function positiveInt(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;
}

/** Parses a non-negative integer, or returns `undefined` for anything else. */
export function nonNegativeInt(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined;
}

/** Returns a trimmed non-empty string, or `undefined` for anything else. */
export function trimmedString(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

/** Returns a deduplicated list of trimmed non-empty strings. */
export function sanitizeStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    const result: string[] = [];
    for (const item of value) {
        const text = trimmedString(item);
        if (text !== undefined && !result.includes(text)) result.push(text);
    }
    return result;
}
