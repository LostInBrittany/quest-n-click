// @vitest-environment happy-dom
// A choice bubble for the places that join one pin (4.8.0, #569). `map.joined: 'bubble'`: a pin with several open places
// is one pin of normal size, one face and a count badge, "!" when any of its places has news, "here" when the hero is at
// any of them; a tap opens a bubble with a row per open place (its portrait or the pin icon, its name, its "!", the
// current one marked), each row travelling as a face does. A tap outside, the map's back button or Escape closes it.
// A pin with one open place is an ordinary pin; `'row'` (the default) keeps the row of faces; dots get one dot and the
// badge, hidden one transparent spot without a badge. The validator refuses another value.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@engine/dom/app';
import { openMap } from '@engine/dom/map-view';
import type { GameDef, MapDef } from '@engine/core/types';
import { game as demo } from '../../games/demo/game';
import { validate } from '@engine/tools/validate';
import { mini, miniLayouts } from '../fixtures/mini';

const MAP: MapDef = {
  start: 'land',
  joined: 'bubble',
  regions: { land: { name: 'Land', image: 'map/land' } },
  places: {
    town: { name: 'Town', room: 'a', region: 'land', pos: [30, 40] },
    office: { name: 'Town: the office', room: 'b', region: 'land', pos: [30, 40], portrait: 'bea/face', joins: 'town' },
    hall: {
      name: 'Town: the hall',
      room: 'b',
      region: 'land',
      pos: [30, 40],
      portrait: ['cid/face', 'dan/face'],
      joins: 'town',
      news: 'always',
    },
    village: { name: 'Village', room: 'b', region: 'land', pos: [60, 70], portrait: 'eve/face' },
  },
};

async function start(map: MapDef, unlocked: string[], room = 'a') {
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

const pins = () => [...document.querySelectorAll<HTMLElement>('.mapview .pin')];
const bubble = () => document.querySelector<HTMLElement>('.mapview .mapbubble');
const rows = () => [...document.querySelectorAll<HTMLElement>('.mapview .mapbubble .bubrow')];
const close = () => (document.querySelector('.choice.gl') as HTMLElement).click();
const ALL = ['town', 'office', 'hall', 'village'];

describe("a choice bubble for joined places (map.joined: 'bubble', #569)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('draws one pin of normal size with one face, a count badge and the "!" of any of its places', async () => {
    const app = await start(MAP, ALL);
    const open = openMap(app, app.engine.state);
    const [town, village] = pins();
    expect(pins()).toHaveLength(2);
    expect(town!.tagName).toBe('BUTTON');
    expect(town!.classList.contains('grouped')).toBe(true);
    expect(town!.querySelectorAll('.facebtn')).toHaveLength(0);
    // The host has no portrait: the first open place's face.
    expect([...town!.querySelectorAll('img.face')].map((i) => i.getAttribute('src'))).toEqual([
      app.bank.img('bea/face'),
    ]);
    expect(town!.querySelector('.count')!.textContent).toBe('3');
    expect(town!.querySelector('img.news')).not.toBeNull();
    expect(town!.getAttribute('aria-haspopup')).toBe('dialog');
    expect(town!.getAttribute('aria-expanded')).toBe('false');
    expect(town!.getAttribute('aria-label')).toBe('Town (3)');
    // Normal size: the width of a one-place pin.
    expect(town!.style.width).toBe(village!.style.width);
    close();
    await open;
    app.destroy();
  });

  it("uses the host's portrait when it has one, and is here when the hero is at any of its places", async () => {
    const map = structuredClone(MAP);
    map.places.town!.portrait = ['ann/face', 'zed/face'];
    const app = await start(map, ALL, 'b');
    const open = openMap(app, app.engine.state);
    const town = pins()[0]!;
    expect(town.querySelector('img.face')!.getAttribute('src')).toBe(app.bank.img('ann/face'));
    expect(town.classList.contains('here')).toBe(true);
    close();
    await open;
    app.destroy();
  });

  it('opens a bubble with a row per open place, its face or the pin icon, its "!", the current one marked', async () => {
    const app = await start(MAP, ALL);
    const open = openMap(app, app.engine.state);
    const town = pins()[0]!;
    expect(bubble()).toBeNull();
    town.click();
    expect(bubble()).not.toBeNull();
    expect(bubble()!.getAttribute('role')).toBe('dialog');
    expect(bubble()!.getAttribute('aria-label')).toBe('Town');
    expect(town.getAttribute('aria-expanded')).toBe('true');
    expect(rows().map((r) => r.tagName)).toEqual(['BUTTON', 'BUTTON', 'BUTTON']);
    expect(rows().map((r) => r.getAttribute('aria-label'))).toEqual(['Town', 'Town: the office', 'Town: the hall']);
    expect(rows().map((r) => r.querySelector('img.face')?.getAttribute('src'))).toEqual([
      app.bank.img('ui/pin'),
      app.bank.img('bea/face'),
      app.bank.img('cid/face'),
    ]);
    expect(rows().map((r) => r.querySelector('.name')?.textContent)).toEqual([
      'Town',
      'Town: the office',
      'Town: the hall',
    ]);
    expect(rows().map((r) => !!r.querySelector('img.news'))).toEqual([false, false, true]);
    expect(rows().map((r) => r.classList.contains('here'))).toEqual([true, false, false]);
    expect(rows()[0]!.getAttribute('aria-current')).toBe('true');
    // Focus goes into the bubble.
    await Promise.resolve();
    expect(document.activeElement).toBe(rows()[0]);
    // A tap on the pin again closes it.
    town.click();
    expect(bubble()).toBeNull();
    close();
    await open;
    app.destroy();
  });

  it('a row travels to its place as a face does', async () => {
    const app = await start(MAP, ALL);
    const open = openMap(app, app.engine.state);
    pins()[0]!.click();
    rows()[2]!.click();
    expect(await open).toBe('hall');
    expect(document.querySelector('.mapview')).toBeNull();
    app.destroy();
  });

  it('closes on a tap outside, on Escape (focus back on the pin) and with the map', async () => {
    const app = await start(MAP, ALL);
    const open = openMap(app, app.engine.state);
    const town = pins()[0]!;
    town.click();
    document.querySelector<HTMLElement>('.mapview')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(bubble()).toBeNull();
    expect(town.getAttribute('aria-expanded')).toBe('false');
    town.click();
    await Promise.resolve();
    rows()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(bubble()).toBeNull();
    expect(document.activeElement).toBe(town);
    expect(document.querySelector('.mapview')).not.toBeNull(); // Escape closed the bubble, not the map
    // Escape with the focus elsewhere: the game's keyboard closes the bubble before the map.
    town.click();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(bubble()).toBeNull();
    expect(document.querySelector('.mapview')).not.toBeNull();
    town.click();
    close();
    expect(await open).toBeNull();
    expect(bubble()).toBeNull();
    app.destroy();
  });

  it('a pin with one open place is an ordinary pin, and the list is unchanged', async () => {
    const app = await start(MAP, ['town', 'village']);
    const open = openMap(app, app.engine.state);
    const town = pins()[0]!;
    expect(town.classList.contains('grouped')).toBe(false);
    expect(town.querySelector('.count')).toBeNull();
    expect(town.hasAttribute('aria-haspopup')).toBe(false);
    town.click();
    expect(bubble()).toBeNull();
    expect(await open).toBeNull(); // the current place: the map closes
    app.destroy();
  });

  it('keeps the "Where to?" list as it was, one line per place', async () => {
    const app = await start(MAP, ALL);
    const open = openMap(app, app.engine.state);
    const names = [...document.querySelectorAll('.choices .choice')].map((c) => c.textContent);
    expect(names).toEqual([
      '• Town',
      '• Town: the office',
      '• Town: the hall !',
      '• Village',
      expect.stringContaining('•'),
    ]);
    close();
    await open;
    app.destroy();
  });

  it("the default ('row') keeps the row of faces", async () => {
    const { joined: _, ...map } = MAP;
    const app = await start(map, ALL);
    const open = openMap(app, app.engine.state);
    expect(pins()[0]!.querySelectorAll('.facebtn').length).toBe(4); // pin icon, bea, cid, dan
    expect(pins()[0]!.querySelector('.count')).toBeNull();
    close();
    await open;
    app.destroy();
  });

  it('with dots, one dot and the badge; with hidden, one transparent spot without a badge', async () => {
    // The hero away from the city (in the village's room), so the city's spot shows its dot.
    const away = structuredClone(MAP);
    away.places.town!.room = 'b';
    away.places.village!.room = 'a';
    const dots = await start({ ...away, pins: 'dots' }, ALL);
    let open = openMap(dots, dots.engine.state);
    let town = pins()[0]!;
    expect(town.classList.contains('grouped')).toBe(true);
    expect(town.querySelectorAll('.dot')).toHaveLength(1);
    expect(town.querySelector('.count')!.textContent).toBe('3');
    town.click();
    expect(rows()).toHaveLength(3);
    close();
    await open;
    dots.destroy();

    const hidden = await start({ ...MAP, pins: 'hidden' }, ALL);
    open = openMap(hidden, hidden.engine.state);
    town = pins()[0]!;
    expect(town.classList.contains('grouped')).toBe(true);
    expect(town.querySelectorAll('.face')).toHaveLength(1);
    expect(town.querySelector('img.face')).toBeNull();
    expect(town.querySelector('.count')).toBeNull();
    town.click();
    expect(rows()).toHaveLength(3);
    close();
    await open;
    hidden.destroy();
  });

  it('the validator accepts row and bubble and refuses another value', () => {
    const g = structuredClone(demo) as GameDef;
    if (!g.map) throw new Error('the demo has a map');
    const errs = () => validate(g, {}).errors.filter((e) => /joined/.test(e));
    expect(errs()).toEqual([]);
    g.map.joined = 'row';
    expect(errs()).toEqual([]);
    g.map.joined = 'bubble';
    expect(errs()).toEqual([]);
    (g.map as { joined: string }).joined = 'stack';
    expect(errs()).toEqual(['map › unknown joined: "stack" (row or bubble)']);
  });
});
