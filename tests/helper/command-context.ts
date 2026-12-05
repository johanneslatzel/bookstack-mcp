import { vi } from 'vitest';
import type { CommandContext } from '@johannes.latzel/terminal';

export interface MockStdout {
    write: ReturnType<typeof vi.fn>;
}

export interface MockContext {
    ctx: CommandContext;
    stdout: MockStdout;
}

export function makeContext(): MockContext {
    const stdout: MockStdout = { write: vi.fn() };
    const ctx = {
        // Commands only write to stdout; the rest of the stream surface is unused here.
        stdout: stdout as unknown as NodeJS.WriteStream,
        stdin: undefined,
        state: {},
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
        exit: vi.fn(),
        // The commands read stdout and logger; the remaining context members are unused.
    } as unknown as CommandContext;
    return { ctx, stdout };
}

export function output(ctx: CommandContext): string {
    // output() is only called with contexts created by makeContext().
    return (ctx.stdout as unknown as MockStdout).write.mock.calls
        .map((call) => String(call[0]))
        .join('');
}
