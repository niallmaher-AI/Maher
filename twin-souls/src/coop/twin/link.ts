/** The one line to the server, and the agreement that runs over it. Everything in this folder shares them. */
import { Agreement } from './Agreement';
import { Wire } from './Wire';

export const wire = new Wire();
export const pact = new Agreement(() => wire.slot, (m) => wire.say(m));
/** The two heroes, by the seat of their player. */
export const NAMES: [string, string] = ['Kael', 'Umbra'];
export const friendName = (): string => NAMES[wire.slot ? 0 : 1];
