// The validator's checks of a `{ minigame }` command (4.8.0, #577 for its flags): the minigame is known, and its `reads`
// and `writes` are lists of flag ids, each named once, `writes` never the minigame's own result `minigame.<id>`. A
// written flag counts as set (the story may read it), a read or written one as read (the minigame is given it).
import type { Cmd } from '../../core/types';

type MinigameCmd = Extract<Cmd, { minigame: unknown }>;

export function minigameChecks(
  c: MinigameCmd,
  where: string,
  o: {
    err: (where: string, msg: string) => void;
    known?: string[];
    flagsRead: Map<string, string>;
    setF: (f: string, where: string) => void;
  },
): void {
  if (o.known && !o.known.includes(c.minigame))
    o.err(where, `unknown minigame: "${c.minigame}" (known: ${o.known.join(', ')})`);
  for (const key of ['reads', 'writes'] as const) {
    const list: unknown = c[key];
    if (list === undefined) continue;
    if (!Array.isArray(list)) {
      o.err(where, `${key}: a list of flag ids`);
      continue;
    }
    const seen = new Set<unknown>();
    for (const f of list) {
      if (typeof f !== 'string' || !f) o.err(where, `${key}: ${JSON.stringify(f)} is not a flag id`);
      else if (seen.has(f)) o.err(where, `${key}: "${f}" is named twice`);
      else if (key === 'writes' && f.startsWith('minigame.'))
        o.err(where, `${key}: "${f}" is the minigame's own result`);
      else {
        if (key === 'writes') o.setF(f, `${where}.writes`);
        if (!o.flagsRead.has(f)) o.flagsRead.set(f, `${where}.${key}`);
      }
      seen.add(f);
    }
  }
}
