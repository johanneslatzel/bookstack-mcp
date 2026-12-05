import {
    createEnvReader,
    EmptyStringPolicy,
    NumberParsing,
    RangePolicy,
} from '@johannes.latzel/env';

/** Shared environment reader for bookstack-mcp. */
export const env = createEnvReader({
    emptyString: EmptyStringPolicy.Unset,
    trimOptionalString: true,
    numberParsing: NumberParsing.Strict,
    rangePolicy: RangePolicy.Fallback,
});
