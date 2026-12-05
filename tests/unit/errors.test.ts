import { describe, expect, it } from 'vitest';
import { errorMessage } from '../../src/lib/errors.js';

describe('errorMessage', () => {
    it('returns the message of an Error', () => {
        expect(errorMessage(new Error('boom'))).toBe('boom');
    });

    it('stringifies non-Error values', () => {
        expect(errorMessage('boom')).toBe('boom');
        expect(errorMessage(42)).toBe('42');
    });
});
