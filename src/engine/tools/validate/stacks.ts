// The validator's checks of the stacked images (`GameDef.stacks`, next, #575): each stack has layers, each layer is an
// image id with `{flag}` placeholders, and, with the manifest, matches at least one of its images; a stack's id is not
// also a file (the stack would hide it). `imageCheck` is the validator's check of an image id, a stack's id included.
import type { GameDef } from '../../core/types';
import { isLayer, layerFlags, layerMatcher } from '../../core/stacks';

/** The check of an image id: in the manifest when there is one, or a stacked image's id (its layers are checked below). */
export function imageCheck(
  game: GameDef,
  images: Record<string, unknown> | undefined,
  err: (where: string, msg: string) => void,
): (id: string | undefined, where: string) => void {
  return (id, where) => {
    if (id && images && !images[id] && !game.stacks?.[id]) err(where, `image not found: "${id}"`);
  };
}

export function stackChecks(
  game: GameDef,
  o: { err: (where: string, msg: string) => void; images?: Record<string, unknown>; flagsRead?: Map<string, string> },
): void {
  const { err, images, flagsRead } = o;
  const ids = images ? Object.keys(images) : [];
  for (const [id, def] of Object.entries(game.stacks ?? {})) {
    const w = `stacks.${id}`;
    const layers: unknown[] = Array.isArray(def?.layers) ? def.layers : [];
    if (!layers.length) err(w, 'no layers');
    if (images?.[id]) err(w, 'is also an image of the manifest');
    for (const l of layers) {
      // A layer reads its flags: no "set but never read" for an avatar's choices.
      if (typeof l === 'string') for (const f of layerFlags(l)) if (!flagsRead?.has(f)) flagsRead?.set(f, w);
      if (!isLayer(l)) err(w, `layer ${JSON.stringify(l)} is not an image id with {flag} placeholders`);
      else if (images && !ids.some((x) => layerMatcher(l).test(x))) err(w, `layer "${l}" matches no image`);
    }
  }
}
