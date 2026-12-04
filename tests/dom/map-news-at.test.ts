// @vitest-environment happy-dom
// Where the map's news marker sits (4.8.0, #573). `newsAt: [dx, dy]`, on the map (every place) or on a place (its own): the
// centre of the "!" relative to the place's `pos`, in % of the map like `pos`, whatever the pin style. A pin that
// several places join takes its own place's value. Unset, the "!" stays where it always was (in the pin's box, or beside
// the standing hero's head). The bubble's rows and the list keep theirs; the validator wants two finite numbers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@engine/dom/app';
import { openMap } from '@engine/dom/map-view';
import type { GameDef, MapDef } from '@engine/core/types';
import { game as demo } from '../../games/demo/game';
import { validate } from '@engine/tools/validate';
import { mini, miniLayouts } from '../fixtures/mini';

const MAP: MapDef = {
  start: 'land',
  regions: { land: { name: 'Land', image: 'map/land' } },
  places: {
    town: { name: 'Town', room: 'a', region: 'land', pos: [30, 40], portrait: 'ann/face', news: 'always' },
    village: { name: 'Village', room: 'b', region: 'land', pos: [60, 70], portrait: 'eve/face', news: 'always' },
  },
};

async function start(map: MapDef, unlocked = Object.keys(map.places), room = 'b') {
  document.body.innerHTML = '';
  vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({ width: 844, height: 390 } as DOMRect);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 404 }));
  const base = mini();
  const game: GameDef = {
    ...base,
    ui: demo.ui,
    skin: { ...demo.skin, icons: { ...demo.skin.icons, pin: 'ui/pin', news: 'ui/news' } },
    map,
    start: { ...base.start, room, unlocked, flags: { ...base.start.flags, always: true } },
  };
  const app = new App({ root: document.body, game, layouts: miniLayouts, manifest: { images: {} } });
  await app.engine.newGame();
  return app;
}

const pin = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('.mapview .pin')].find(
    (p) => p.getAttribute('aria-label')?.startsWith(label) || p.querySelector(`[aria-label^="${label}"]`),
  )!;
const anchored = () => [...document.querySelectorAll<HTMLElement>('.mapview .newsat')];
const close = () => (document.querySelector('.choice.gl') as HTMLElement).click();

describe("the map's news marker, placed relative to its place (newsAt, #573)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('unset, the "!" stays in the pin\'s box, as before, on faces and on dots', async () => {
    for (const pins of [undefined, 'dots', 'hidden'] as const) {
      const app = await start({ ...MAP, ...(pins ? { pins } : {}) }, undefined, 'a');
      const open = openMap(app, app.engine.state);
      expect(anchored()).toEqual([]);
      expect(pin('Village').querySelector(':scope > img.news')).not.toBeNull();
      close();
      await open;
      app.destroy();
    }
  });

  it('the map\'s newsAt puts each place\'s "!" at its pos plus the offset, in % of the map', async () => {
    const app = await start({ ...MAP, newsAt: [2, -5] });
    const open = openMap(app, app.engine.state);
    expect(pin('Town').querySelector('img.news')).toBeNull();
    const marks = anchored();
    expect(marks.map((m) => [m.style.left, m.style.top])).toEqual([
      ['32%', '35%'],
      ['62%', '65%'],
    ]);
    for (const m of marks) {
      expect(m.querySelector('img.news')!.getAttribute('src')).toBe(app.bank.img('ui/news'));
      expect(m.style.width).not.toBe('');
    }
    close();
    await open;
    app.destroy();
  });

  it("a place's newsAt overrides the map's, and [0, 0] sits on the place", async () => {
    const map = structuredClone({ ...MAP, newsAt: [2, -5] as [number, number] });
    map.places.village!.newsAt = [0, 0];
    const app = await start(map);
    const open = openMap(app, app.engine.state);
    expect(anchored().map((m) => [m.style.left, m.style.top])).toEqual([
      ['32%', '35%'],
      ['60%', '70%'],
    ]);
    close();
    await open;
    app.destroy();
  });

  it('only the places that set it move when the map has none', async () => {
    const map = structuredClone(MAP);
    map.places.town!.newsAt = [-1, 1];
    const app = await start(map);
    const open = openMap(app, app.engine.state);
    expect(anchored().map((m) => [m.style.left, m.style.top])).toEqual([['29%', '41%']]);
    expect(pin('Village').querySelector(':scope > img.news')).not.toBeNull();
    close();
    await open;
    app.destroy();
  });

  it("a pin that several places join takes its own place's value, row or bubble", async () => {
    for (const joined of ['row', 'bubble'] as const) {
      const map: MapDef = structuredClone({
        ...MAP,
        joined,
        places: {
          ...MAP.places,
          town: { ...MAP.places.town!, news: undefined, newsAt: [0, -3] as [number, number] },
          office: {
            name: 'Town: the office',
            room: 'b',
            region: 'land',
            pos: [30, 40] as [number, number],
            joins: 'town',
            news: 'always',
            newsAt: [9, 9] as [number, number],
          },
        },
      });
      const app = await start(map, ['town', 'office', 'village'], 'a');
      const open = openMap(app, app.engine.state);
      expect(anchored().map((m) => [m.style.left, m.style.top])).toEqual([['30%', '37%']]);
      if (joined === 'bubble') {
        pin('Town').click();
        // The bubble's rows keep their own "!".
        const rows = [...document.querySelectorAll<HTMLElement>('.mapbubble .bubrow')];
        expect(rows.map((r) => !!r.querySelector('img.news'))).toEqual([false, true]);
      }
      close();
      await open;
      app.destroy();
    }
  });

  it('on dots, the "!" of the place where the hero stands goes to newsAt, not beside the head', async () => {
    const app = await start({ ...MAP, pins: 'dots', newsAt: [0, -4] }, undefined, 'a');
    const open = openMap(app, app.engine.state);
    expect(document.querySelector('.mapview .standing')).not.toBeNull();
    expect(document.querySelector('.mapview .standing img.news')).toBeNull();
    expect(anchored().map((m) => [m.style.left, m.style.top])).toEqual([
      ['30%', '36%'],
      ['60%', '66%'],
    ]);
    close();
    await open;
    app.destroy();
  });

  it('keeps the "Where to?" list as it was', async () => {
    const app = await start({ ...MAP, newsAt: [0, -4] });
    const open = openMap(app, app.engine.state);
    const names = [...document.querySelectorAll('.choices .choice')].map((c) => c.textContent);
    expect(names).toEqual(['• Town !', '• Village !', expect.stringContaining('•')]);
    close();
    await open;
    app.destroy();
  });

  it('the validator wants two finite numbers, on the map and on a place', () => {
    const g = structuredClone(demo) as GameDef;
    if (!g.map) throw new Error('the demo has a map');
    const place = Object.keys(g.map.places)[0]!;
    const errs = () => validate(g, {}).errors.filter((e) => /newsAt/.test(e));
    expect(errs()).toEqual([]);
    g.map.newsAt = [1.5, -3];
    g.map.places[place]!.newsAt = [0, 0];
    expect(errs()).toEqual([]);
    for (const bad of [[1], [1, 2, 3], ['1', 2], [Number.NaN, 0], [0, Number.POSITIVE_INFINITY], 'up']) {
      (g.map as { newsAt: unknown }).newsAt = bad;
      (g.map.places[place] as { newsAt: unknown }).newsAt = bad;
      expect(errs()).toEqual([
        `map.${place} › newsAt must be two finite numbers [dx, dy], in % of the map`,
        'map › newsAt must be two finite numbers [dx, dy], in % of the map',
      ]);
    }
  });
});
