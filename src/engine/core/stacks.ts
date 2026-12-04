// Images stacked from layers whose names come from flags (4.8.0, #575): `GameDef.stacks`. Pure: which image ids a stack
// draws in a state (the player composes them, dom/stacks.ts), and which files of the manifest a stack can use (the
// asset graph caches them, the validator wants each layer to match one, the asset step prepares them untrimmed).
import type { Id, StackDef, Value } from './types';

/** A `{flag}` placeholder in a layer. */
const PLACEHOLDER = /\{([^{}\s/]+)\}/g;
/** A flag's value that can stand in an image id: letters, digits, `_` and `-`. */
const NAME = /^[A-Za-z0-9_-]+$/;
/** The value that leaves a layer out, as do an unset flag, false and an empty string. */
const STACK_NONE = 'none';

/** The flags a layer names, in order. */
export function layerFlags(layer: string): string[] {
  return [...layer.matchAll(PLACEHOLDER)].map((m) => m[1] as string);
}

/**
 * The image ids a stack draws with these flags, bottom first: each layer with its placeholders replaced by the flags'
 * values. A layer is left out while one of its flags is unset, false, empty, `'none'`, or holds anything but a name.
 */
export function resolveStack(def: StackDef, flags: Readonly<Record<Id, Value | undefined>>): Id[] {
  const out: Id[] = [];
  for (const layer of def.layers) {
    let ok = true;
    const id = layer.replace(PLACEHOLDER, (_, f: string) => {
      const v = flags[f];
      const s = v === undefined || v === false ? '' : String(v);
      if (!s || s === STACK_NONE || !NAME.test(s)) ok = false;
      return s;
    });
    if (ok) out.push(id);
  }
  return out;
}

/** A layer as a pattern over image ids: each placeholder stands for one name (letters, digits, `_`, `-`). */
export function layerMatcher(layer: string): RegExp {
  let src = '';
  let last = 0;
  for (const m of layer.matchAll(PLACEHOLDER)) {
    src += escapeRe(layer.slice(last, m.index)) + '([A-Za-z0-9_-]+)';
    last = (m.index ?? 0) + m[0].length;
  }
  return new RegExp(`^${src}${escapeRe(layer.slice(last))}$`);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The image ids among `ids` that a stack can draw (a layer's pattern matches them), sorted. */
export function stackFiles(def: StackDef, ids: Iterable<string>): string[] {
  const ms = def.layers.filter((l) => typeof l === 'string').map(layerMatcher);
  return [...new Set([...ids].filter((id) => ms.some((m) => m.test(id))))].sort();
}

/** True when a layer is an image id (`folder/name`) whose parts may hold `{flag}` placeholders. */
export function isLayer(layer: unknown): layer is string {
  if (typeof layer !== 'string' || /\{\}/.test(layer)) return false;
  return /^[a-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(layer.replace(PLACEHOLDER, 'x'));
}
