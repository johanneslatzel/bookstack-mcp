import { Command, CommandContainer } from '@johannes.latzel/terminal';

export function findCommand(container: CommandContainer, ...names: string[]): Command {
    if (names.length === 0) throw new Error('command name required');
    let current: Command | CommandContainer = container;
    for (const name of names) {
        if (!(current instanceof CommandContainer)) {
            throw new Error(`command ${names.join(' ')} not found`);
        }
        const next = current.commands().find((candidate) => candidate.name() === name);
        if (!next) {
            throw new Error(`command ${names.join(' ')} not found`);
        }
        current = next;
    }
    // The loop exits only after current has been narrowed to a Command.
    return current as Command;
}
