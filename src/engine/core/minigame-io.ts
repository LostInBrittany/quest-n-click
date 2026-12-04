// The flags a minigame reads and writes (4.8.0, #577): `{ minigame, reads, writes }`. Pure: the values a minigame is
// given, and the values of the ones it ends with that the engine keeps (declared in `writes`, never its own result
// flag `minigame.<id>`, each a string, a finite number or a boolean). A replay keeps recorded values the same way.
import type { Id, Value } from './types';

/** The current values of the flags a command reads and writes; an unset flag is absent. */
export function minigameInputs(
  flags: Readonly<Record<Id, Value>>,
  reads: readonly Id[] = [],
  writes: readonly Id[] = [],
): Record<Id, Value> {
  const out: Record<Id, Value> = {};
  for (const f of [...reads, ...writes]) if (flags[f] !== undefined) out[f] = flags[f];
  return out;
}

/** True for a value a flag can hold: a string, a finite number or a boolean. */
const isFlagValue = (v: unknown): v is Value =>
  typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v));

/** The values among `values` the engine sets: the flags of `writes` (not `minigame.*`), each a flag value. */
export function minigameWrites(writes: readonly Id[], values: unknown): Record<Id, Value> {
  const out: Record<Id, Value> = {};
  if (!values || typeof values !== 'object' || Array.isArray(values)) return out;
  for (const f of writes) {
    if (f.startsWith('minigame.') || !Object.hasOwn(values, f)) continue;
    const v = (values as Record<string, unknown>)[f];
    if (isFlagValue(v)) out[f] = v;
  }
  return out;
}
