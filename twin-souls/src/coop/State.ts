/** What Colyseus keeps the same on the server and in both browsers. It sends only what has changed, up to twenty times a second. */
import { schema, t, type SchemaType } from '@colyseus/schema';

export const SeatState = schema({
  here: t.boolean(), ready: t.boolean(), paused: t.boolean(),
  /** Rises with every new position, so that a browser can tell a new one from an old one. */
  step: t.number(), x: t.number(), y: t.number(), z: t.number(), yaw: t.number(), speed: t.number(), climbing: t.boolean(), sneaking: t.boolean(),
}, 'SeatState');
export type SeatState = SchemaType<typeof SeatState>;

export const HillState = schema({
  /** The record (rules/Record.ts) as text. It changes seldom and as a whole. */
  rec: t.string(), savedAt: t.number(), first: SeatState, second: SeatState,
}, 'HillState');
export type HillState = SchemaType<typeof HillState>;
