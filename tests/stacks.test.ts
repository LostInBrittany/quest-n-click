// Images stacked from layers whose names come from flags (core/stacks.ts, #575): a player-made avatar shown wherever an
// image id is taken. A layer `'doodle/hair-{avatar_hair}-{avatar_colour}'` names an image once its flags hold values;
// a flag unset, false, empty or 'none' leaves the layer out. The tools see a stack too: refs lists its layers (the asset
// step prepares every file matching them, untrimmed), the asset graph caches them where the stack is used, the
// validator checks the stacks and accepts their ids as images, and the fingerprint's presentation takes them.
import { describe, expect, it } from 'vitest';
import { assetGraph } from '@engine/core/asset-graph';
import { compileGame } from '@engine/core/define';
import { presentationOf } from '@engine/core/fingerprint';
import { canonicalJson } from '@engine/core/canonical';
import { layerMatcher, resolveStack, stackFiles } from '@engine/core/stacks';
import type { GameDef, StackDef } from '@engine/core/types';
import { validate } from '@engine/tools/validate';
import { shownFlags } from '@engine/tools/lint-hero';
import { collectRefs } from '../tools/refs';
import { game as demo, manifest } from '../games/demo';

const AVATAR: StackDef = {
  layers: [
    'doodle/face-{avatar_face}',
    'doodle/hair-{avatar_hair}-{avatar_colour}',
    'doodle/glasses-{avatar_glasses}',
    'doodle/frame',
  ],
};

const IMAGES = [
  'doodle/face-00',
  'doodle/face-03',
  'doodle/hair-05-01',
  'doodle/hair-05-03',
  'doodle/glasses-02',
  'doodle/frame',
  'doodle/faces',
  'items/key',
];

/** The demo with the avatar stack as the key's icon, and its layers in the manifest. */
function withStack(): { game: GameDef; images: Record<string, [number, number]> } {
  const game = structuredClone(demo) as GameDef;
  game.stacks = { 'avatar/me': structuredClone(AVATAR) };
  const key = Object.keys(game.items)[0]!;
  game.items[key]!.icon = 'avatar/me';
  const images: Record<string, [number, number]> = { ...manifest.images };
  for (const id of IMAGES) images[id] = [420, 420];
  return { game, images };
}

describe('resolving a stack against the flags (#575)', () => {
  it('names each layer from its flags, bottom first', () => {
    expect(
      resolveStack(AVATAR, { avatar_face: '03', avatar_hair: '05', avatar_colour: '01', avatar_glasses: '02' }),
    ).toEqual(['doodle/face-03', 'doodle/hair-05-01', 'doodle/glasses-02', 'doodle/frame']);
  });

  it('leaves out a layer whose flag is unset, false, empty, none or not a name', () => {
    for (const glasses of [undefined, false, '', 'none', '../x', 'a b'])
      expect(
        resolveStack(AVATAR, {
          avatar_face: '03',
          avatar_hair: '05',
          avatar_colour: '01',
          ...(glasses === undefined ? {} : { avatar_glasses: glasses }),
        }),
      ).toEqual(['doodle/face-03', 'doodle/hair-05-01', 'doodle/frame']);
    // One missing flag of two leaves the layer out.
    expect(resolveStack(AVATAR, { avatar_face: '00', avatar_hair: '05' })).toEqual(['doodle/face-00', 'doodle/frame']);
  });

  it('writes a number or true as it reads', () => {
    expect(resolveStack({ layers: ['a/b-{n}', 'a/c-{t}'] }, { n: 3, t: true })).toEqual(['a/b-3', 'a/c-true']);
  });

  it('matches a layer against the image ids, a placeholder standing for one name', () => {
    const m = layerMatcher('doodle/hair-{avatar_hair}-{avatar_colour}');
    expect(m.test('doodle/hair-05-01')).toBe(true);
    expect(m.test('doodle/hair-05')).toBe(false);
    expect(m.test('doodle/hair-05-01/x')).toBe(false);
    expect(stackFiles(AVATAR, IMAGES)).toEqual([
      'doodle/face-00',
      'doodle/face-03',
      'doodle/frame',
      'doodle/glasses-02',
      'doodle/hair-05-01',
      'doodle/hair-05-03',
    ]);
  });
});

describe('the tools and a stack (#575)', () => {
  it('refs lists the layers to prepare, and never the stack id as a file', () => {
    const { game } = withStack();
    const refs = collectRefs({ game });
    expect(refs.images).not.toContain('avatar/me');
    expect(refs.layers).toEqual(AVATAR.layers);
    expect(collectRefs({ game: demo }).layers).toEqual([]);
  });

  it('the asset graph caches every file a stack can use where the stack is shown', () => {
    const { game, images } = withStack();
    const graph = assetGraph(game, { manifest: { images } });
    expect(graph.game).not.toContain('img:avatar/me');
    for (const f of ['doodle/face-00', 'doodle/hair-05-03', 'doodle/frame']) expect(graph.game).toContain(`img:${f}`);
    expect(graph.game).not.toContain('img:doodle/faces');
    // Without a manifest the stack's files are unknown: the stack id is not a file either.
    expect(assetGraph(game).game).not.toContain('img:avatar/me');
  });

  it('the validator accepts a stack id as an image and checks the stacks', () => {
    const { game, images } = withStack();
    const errs = (g: GameDef = game) =>
      validate(g, {}, { assets: { images } }).errors.filter((e) => /stack|avatar|doodle/.test(e));
    expect(errs()).toEqual([]);
    game.stacks!['avatar/me']!.layers.push('doodle/hat-{avatar_hat}');
    game.stacks!.empty = { layers: [] };
    game.stacks!['doodle/frame'] = { layers: ['doodle/frame'] };
    (game.stacks as Record<string, unknown>).odd = { layers: ['doodle/face-{}', 'no-folder', 7] };
    expect(errs()).toEqual([
      'stacks.avatar/me › layer "doodle/hat-{avatar_hat}" matches no image',
      'stacks.empty › no layers',
      'stacks.doodle/frame › is also an image of the manifest',
      'stacks.odd › layer "doodle/face-{}" is not an image id with {flag} placeholders',
      'stacks.odd › layer "no-folder" is not an image id with {flag} placeholders',
      'stacks.odd › layer 7 is not an image id with {flag} placeholders',
    ]);
  });

  it('a flag a layer names is read: no "set but never read", and the lint shows it', () => {
    const { game, images } = withStack();
    game.start.flags = { ...game.start.flags, avatar_face: '03', avatar_hat: 'cap' };
    const infos = validate(game, {}, { assets: { images } }).warnings.filter((w) => /never read/.test(w));
    expect(infos.some((w) => w.includes('"avatar_face"'))).toBe(false);
    expect(infos.some((w) => w.includes('"avatar_hat"'))).toBe(true);
    expect([...shownFlags(game)]).toEqual(expect.arrayContaining(['avatar_face', 'avatar_hair', 'avatar_colour']));
  });

  it("the fingerprint's presentation takes the stacks, and a game without any keeps its hash", () => {
    const plain = canonicalJson(presentationOf(compileGame(structuredClone(demo)), manifest));
    const same = structuredClone(demo) as GameDef;
    expect(canonicalJson(presentationOf(compileGame(same), manifest))).toBe(plain);
    const { game } = withStack();
    const a = canonicalJson(presentationOf(compileGame(structuredClone(game)), manifest));
    expect(a).not.toBe(plain);
    game.stacks!['avatar/me']!.layers.pop();
    expect(canonicalJson(presentationOf(compileGame(game), manifest))).not.toBe(a);
  });
});
