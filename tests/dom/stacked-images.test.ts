// @vitest-environment happy-dom
// A stacked image in the player (#575): the bank answers a stack's id with the image the painter composed from the
// layers the flags name, cached per combination; until a new combination is ready the last one stays (or nothing
// shows), and once it is, the inventory, the room and the speech redraw. The size is the first drawn layer's.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@engine/dom/app';
import type { GameDef } from '@engine/core/types';
import { game as demo } from '../../games/demo/game';
import { mini, miniLayouts } from '../fixtures/mini';
import { BLANK_IMAGE } from '@engine/dom/stacks';

const flush = () => new Promise((r) => setTimeout(r, 0));

async function start(flags: Record<string, string> = { avatar_face: '03' }) {
  document.body.innerHTML = '';
  vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({ width: 844, height: 390 } as DOMRect);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 404 }));
  const base = mini();
  const game: GameDef = {
    ...base,
    ui: demo.ui,
    skin: demo.skin,
    stacks: {
      'avatar/me': { layers: ['doodle/face-{avatar_face}', 'doodle/glasses-{avatar_glasses}', 'doodle/frame'] },
    },
    items: { ...base.items, badge: { name: 'badge', icon: 'avatar/me' } },
    start: { ...base.start, flags: { ...base.start.flags, ...flags } },
  };
  const manifest = {
    images: { 'doodle/face-03': [420, 420], 'doodle/frame': [400, 410] } as Record<string, [number, number]>,
  };
  const app = new App({ root: document.body, game, layouts: miniLayouts, manifest });
  // Composed images named after their layers, released when the test says so.
  const calls: string[][] = [];
  const gates: (() => void)[] = [];
  let hold = false;
  app.stacks.compose = (layers) =>
    new Promise((r) => {
      calls.push(layers);
      const done = () => r(`data:image/png;stack=${layers.join('+')}`);
      if (hold) gates.push(done);
      else done();
    });
  await app.engine.newGame();
  await flush();
  return {
    app,
    calls,
    holdNext: () => {
      hold = true;
    },
    release: () => {
      hold = false;
      gates.splice(0).forEach((g) => g());
    },
  };
}

const badgeSrc = () => document.querySelector('.slot[data-id="badge"] img')?.getAttribute('src');

describe('a stacked image in the player (#575)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('the inventory shows the image composed from the layers the flags name', async () => {
    const { app } = await start();
    expect(badgeSrc()).toBe('data:image/png;stack=doodle/face-03+doodle/frame');
    expect(app.bank.img('avatar/me')).toBe(badgeSrc());
    expect(app.bank.size('avatar/me')).toEqual([420, 420]);
    // A plain image id is untouched.
    expect(app.bank.img('i/cle')).toBe(app.bank.file('i/cle'));
    app.destroy();
  });

  it('a flag that changes a layer redraws the inventory once the new image is ready, the old one meanwhile', async () => {
    const { app, calls, holdNext, release } = await start();
    holdNext();
    await app.engine.exec([{ set: ['avatar_glasses', '02'] }], { room: app.engine.room(), fast: false });
    await flush();
    expect(calls.at(-1)).toEqual(['doodle/face-03', 'doodle/glasses-02', 'doodle/frame']);
    expect(badgeSrc()).toBe('data:image/png;stack=doodle/face-03+doodle/frame');
    release();
    await flush();
    expect(badgeSrc()).toBe('data:image/png;stack=doodle/face-03+doodle/glasses-02+doodle/frame');
    // Back to the first combination: from the cache, composed once.
    const n = calls.length;
    await app.engine.exec([{ set: ['avatar_glasses', 'none'] }], { room: app.engine.room(), fast: false });
    await flush();
    expect(badgeSrc()).toBe('data:image/png;stack=doodle/face-03+doodle/frame');
    expect(calls.length).toBe(n);
    app.destroy();
  });

  it('a flag change composes every stack at once, shown or not (a portrait next finds it ready)', async () => {
    const { app, calls } = await start();
    app.game.stacks!['hat/me'] = { layers: ['doodle/hat-{avatar_glasses}'] };
    await app.engine.exec([{ set: ['avatar_glasses', '02'] }], { room: app.engine.room(), fast: false });
    await flush();
    expect(calls).toContainEqual(['doodle/hat-02']);
    expect(app.bank.img('hat/me')).toBe('data:image/png;stack=doodle/hat-02');
    app.destroy();
  });

  it('a stack with no layer to draw is a transparent image', async () => {
    const { app } = await start({});
    expect(app.bank.img('avatar/me')).toBe('data:image/png;stack=doodle/frame');
    app.game.stacks!['avatar/me']!.layers.pop();
    expect(app.bank.img('avatar/me')).toBe(BLANK_IMAGE);
    app.destroy();
  });

  it('without a 2D canvas, the first layer stands for the stack', async () => {
    const { app } = await start();
    const { canvasCompose } = await import('@engine/dom/stacks');
    expect(await canvasCompose(app.bank, ['doodle/face-03', 'doodle/frame'])).toBeNull();
    app.stacks.compose = (layers) => canvasCompose(app.bank, layers);
    await app.engine.exec([{ set: ['avatar_glasses', '02'] }], { room: app.engine.room(), fast: false });
    await flush();
    await flush();
    expect(badgeSrc()).toBe(app.bank.file('doodle/face-03'));
    app.destroy();
  });
});
