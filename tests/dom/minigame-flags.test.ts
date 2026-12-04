// @vitest-environment happy-dom
// A minigame and the flags its command names, in the player (#577): `ctx.flags` holds the values of `reads` and
// `writes`, and what `run(ctx)` resolves with (`{ flags }`) comes back to the engine, which sets the written ones,
// whether the player won or skipped (the minigame decides what a skip leaves).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@engine/dom/app';
import type { GameDef } from '@engine/core/types';
import type { Minigame, MinigameCtx } from '@engine/minigames/types';
import { skipButton } from '@engine/minigames/util';
import { game as demo } from '../../games/demo/game';
import { mini, miniLayouts } from '../fixtures/mini';

/** A builder that offers two faces: a tap on "keep" ends with the face shown, a skip with the matching one. */
const avatar: Minigame = {
  run(ctx: MinigameCtx) {
    return new Promise((resolve) => {
      const face = ctx.flags?.avatar_face ?? '00';
      const keep = document.createElement('button');
      keep.className = 'keep';
      keep.textContent = `keep ${String(face)} (${String(ctx.flags?.heros)})`;
      keep.onclick = () => resolve({ flags: { avatar_face: face === '01' ? '02' : '01' } });
      ctx.root.append(keep);
      skipButton(ctx, ctx.root, () => resolve({ flags: { avatar_face: ctx.flags?.heros === 'adrien' ? '03' : '04' } }));
    });
  },
};

async function start() {
  document.body.innerHTML = '';
  vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({ width: 844, height: 390 } as DOMRect);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 404 }));
  const base = mini();
  const game: GameDef = {
    ...base,
    ui: demo.ui,
    skin: demo.skin,
    start: { ...base.start, flags: { heros: 'adrien', avatar_face: '01' } },
  };
  const app = new App({
    root: document.body,
    game,
    layouts: miniLayouts,
    manifest: { images: {} },
    minigames: { avatar },
  });
  await app.engine.newGame();
  return app;
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const CMD = { minigame: 'avatar', reads: ['heros'], writes: ['avatar_face'] };

describe('a minigame and its flags in the player (#577)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('gives the minigame the flags it reads and writes, and sets what it ends with', async () => {
    const app = await start();
    const done = app.engine.script([CMD as never]);
    await flush();
    const keep = document.querySelector<HTMLButtonElement>('.overlay .keep')!;
    expect(keep.textContent).toBe('keep 01 (adrien)');
    keep.click();
    await done;
    expect(app.engine.state.flags).toMatchObject({ avatar_face: '02', 'minigame.avatar': 'won' });
    app.destroy();
  });

  it('a skip ends with what the minigame says', async () => {
    const app = await start();
    const done = app.engine.script([CMD as never]);
    await flush();
    document.querySelector<HTMLButtonElement>('.overlay .mg-skip')!.click();
    await done;
    expect(app.engine.state.flags).toMatchObject({ avatar_face: '03', 'minigame.avatar': 'skipped' });
    app.destroy();
  });
});
