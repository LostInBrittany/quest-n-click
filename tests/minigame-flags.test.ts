// A minigame reads and writes the flags its command names (#577). `{ minigame, reads, writes }`: the presenter is
// given the current values of both lists (an unset flag absent), the minigame ends with values for `writes`, and the
// engine sets only those, each a string, a finite number or a boolean. The values are recorded in the session beside
// the result (`mgf`, aligned with `mg`) and fed back on a replay, checked the same way. Headless (the solver, a
// presenter that plays nothing), the written flags keep their values. The validator and the puzzle graph see the
// minigame setting its written flags and reading both lists.
import { describe, expect, it } from 'vitest';
import { Engine } from '@engine/core/engine';
import { FakePresenter, MemoryStore } from '@engine/core/ports';
import type { GameDef, Id, MinigameOutcome, MinigameResult, Value } from '@engine/core/types';
import { replay } from '@engine/tools/replay';
import { validate } from '@engine/tools/validate';
import { lintContent } from '@engine/tools/lint';
import { puzzleGraph } from '@engine/tools/puzzle';
import { mini, miniLayouts } from './fixtures/mini';
import { game as demo } from '../games/demo/game';

const AVATAR = {
  minigame: 'avatar',
  reads: ['heros'],
  writes: ['avatar_face', 'avatar_glasses'],
  then: ['Done.'],
};

/** A presenter whose minigame ends as told, and that keeps what it was given. */
function presenter(out: MinigameOutcome | MinigameResult | undefined) {
  const p = new FakePresenter();
  const seen: { id: Id; params: Record<string, unknown>; flags?: Record<Id, Value> }[] = [];
  p.minigame = async (id, params, io) => {
    seen.push({ id, params: params ?? {}, ...(io ? { flags: io.flags } : {}) });
    return out;
  };
  return { p, seen };
}

function game(): GameDef {
  const g = mini();
  g.start = { ...g.start, flags: { heros: 'adrien', avatar_face: '01', other: 'x' } };
  return g;
}

async function play(out: MinigameOutcome | MinigameResult | undefined, cmd: Record<string, unknown> = AVATAR) {
  const { p, seen } = presenter(out);
  const g = game();
  const e = new Engine(g, miniLayouts, p, new MemoryStore());
  await e.newGame();
  await e.script([cmd as never]);
  return { e, g, seen };
}

describe('a minigame reads and writes the flags its command names (#577)', () => {
  it('is given the current values of the flags it reads and writes, an unset one absent', async () => {
    const { seen } = await play({ result: 'won' });
    expect(seen).toEqual([{ id: 'avatar', params: {}, flags: { heros: 'adrien', avatar_face: '01' } }]);
  });

  it('sets the written flags it ends with, and its result', async () => {
    const { e } = await play({ result: 'won', flags: { avatar_face: '03', avatar_glasses: 'none' } });
    expect(e.state.flags).toMatchObject({ avatar_face: '03', avatar_glasses: 'none', 'minigame.avatar': 'won' });
  });

  it('sets nothing it was not allowed to, nor a value that is not a string, a finite number or a boolean', async () => {
    const { e } = await play({
      result: 'skipped',
      flags: {
        avatar_face: { x: 1 } as never,
        avatar_glasses: Number.NaN,
        heros: 'bea',
        other: 'y',
        'minigame.avatar': 'won',
      },
    });
    expect(e.state.flags).toMatchObject({
      heros: 'adrien',
      avatar_face: '01',
      other: 'x',
      'minigame.avatar': 'skipped',
    });
    expect(e.state.flags.avatar_glasses).toBeUndefined();
    const { e: e2 } = await play({ result: 'won', flags: { avatar_face: 3, avatar_glasses: false } });
    expect(e2.state.flags).toMatchObject({ avatar_face: 3, avatar_glasses: false });
  });

  it('a minigame that ends with its result alone sets no flag, and records an empty set beside it', async () => {
    const { e } = await play('won');
    expect(e.state.flags).toMatchObject({ avatar_face: '01', 'minigame.avatar': 'won' });
    expect(e.state.flags.avatar_glasses).toBeUndefined();
    expect(e.session!.log.at(-1)).toMatchObject({ mg: ['won'], mgf: [{}] });
  });

  it('records the values beside the result and feeds them back on a replay, without playing it', async () => {
    const { e, g } = await play({ result: 'won', flags: { avatar_face: '03' } });
    const session = structuredClone(e.session!);
    expect(session.log.at(-1)).toMatchObject({ mg: ['won'], mgf: [{ avatar_face: '03' }] });
    const r = await replay(g, miniLayouts, session);
    expect(r.divergedAt).toBeUndefined();
    expect(r.state.flags).toMatchObject({ avatar_face: '03', 'minigame.avatar': 'won' });
    // A replayed value is checked as a played one: an undeclared flag fed back is left out.
    const forged = structuredClone(session);
    (forged.log.at(-1) as { mgf: Record<string, unknown>[] }).mgf = [{ avatar_face: '04', heros: 'bea' }];
    const r2 = await replay(g, miniLayouts, forged);
    expect(r2.state.flags).toMatchObject({ avatar_face: '04', heros: 'adrien' });
  });

  it('a command without reads or writes is as before: no values given, none taken, nothing recorded', async () => {
    const { e, seen } = await play({ result: 'won', flags: { avatar_face: '09' } }, { minigame: 'avatar' });
    expect(seen).toEqual([{ id: 'avatar', params: {} }]);
    expect(e.state.flags.avatar_face).toBe('01');
    expect(e.session!.log.at(-1)!.mgf).toBeUndefined();
  });

  it('headless, the minigame is not played: its written flags keep their values', async () => {
    const e = new Engine(game(), miniLayouts, new FakePresenter(), new MemoryStore());
    await e.newGame();
    await e.script([AVATAR as never]);
    expect(e.state.flags).toMatchObject({ avatar_face: '01' });
    expect(e.state.flags.avatar_glasses).toBeUndefined();
  });
});

describe('the tools and a minigame that writes flags (#577)', () => {
  const withAvatar = (cmd: Record<string, unknown> = AVATAR) => {
    const g = structuredClone(demo) as GameDef;
    g.start.flags = { ...g.start.flags, heros: 'adrien' };
    g.rooms[0]!.onEnter = [...(g.rooms[0]!.onEnter ?? []), cmd as never];
    // A rule reads a written flag: set by the minigame only.
    g.rooms[0]!.on = [
      ...(g.rooms[0]!.on ?? []),
      {
        id: 'house.avatar-done',
        verb: 'look',
        a: Object.keys(g.rooms[0]!.props ?? {})[0]!,
        if: { flag: 'avatar_glasses', eq: 'none' },
        do: ['No glasses.'],
      } as never,
    ];
    return g;
  };

  it('the validator counts written flags as set and read ones as read, and checks both lists', () => {
    const g = withAvatar();
    const msgs = (x: GameDef) => {
      const r = validate(x, {});
      return [...r.errors, ...r.warnings].filter((m) => /avatar_|heros|reads|writes/.test(m));
    };
    expect(msgs(g)).toEqual([]);
    const bad = withAvatar({ minigame: 'avatar', reads: ['a', 'a', 7], writes: ['minigame.avatar', ''] });
    expect(msgs(bad).filter((m) => / › (reads|writes)/.test(m))).toEqual([
      expect.stringMatching(/ › reads: "a" is named twice$/),
      expect.stringMatching(/ › reads: 7 is not a flag id$/),
      expect.stringMatching(/ › writes: "minigame\.avatar" is the minigame's own result$/),
      expect.stringMatching(/ › writes: "" is not a flag id$/),
    ]);
  });

  it('the puzzle graph and the lint see the minigame producing its written flags', () => {
    const g = withAvatar();
    const graph = puzzleGraph(g);
    expect(graph.edges.some((x) => x.to === 'flag:avatar_glasses' && x.kind === 'produces')).toBe(true);
    const findings = lintContent(g, {}).findings.filter((f) => f.code === 'cond-never-true');
    expect(findings.filter((f) => f.message.includes('avatar_glasses'))).toEqual([]);
  });
});
