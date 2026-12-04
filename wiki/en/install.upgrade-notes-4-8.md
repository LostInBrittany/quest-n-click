# Upgrade notes: 4.8

What 4.8.0 changed. Nothing to change in a game: it builds, plays and saves as on 4.7.4. Every addition is optional,
and a game that does not use one keeps its logic fingerprint.

The upgrade itself is [Upgrade](install.upgrade.md).

<a name="from-4-7-4-to-4-8-0"></a>
<!-- applies: 4.8.0.. -->

## From 4.7.4 to 4.8.0 "Portraits"

Nothing to change in a game: it builds, plays and saves as on 4.7.4. 4.8.0 adds four things a game may use, all
for a game where the player makes choices that show: a crowded map, a player-made avatar, a minigame that works with the
story.

**In a game**, each optional:

- **A choice bubble for a crowded map pin**: `map.joined: 'bubble'` keeps a city that several places join one pin of
  normal size, with a badge counting them; a tap opens a bubble with one row per open place
  ([World map](create.world-map.md#bubble)). The default, `'row'`, keeps the faces side by side as before.
- **The map's "!" where you want it**: `newsAt: [dx, dy]`, on the map or on a place, puts the news marker at the
  place's `pos` plus that offset ([World map](create.world-map.md#news-at)). Unset, it stays where it was.
- **Images stacked from flags**: `stacks` in `game.ts` names images made of layers whose names come from flags, and the
  stack's id goes wherever an image id does ([Images](create.images.md#stacks)). `npm run assets` keeps a layer's full
  canvas: draw the layers of one stack on canvases of the same size, aligned.
- **A minigame that reads and writes flags**: `{ minigame, reads, writes }` gives the minigame the values of both lists
  and sets the flags of `writes` it ends with ([A custom minigame](create.custom-minigame.md#flags),
  [Built-in minigames](create.minigames.md)). The solver does not play a minigame, so give its written flags their defaults
  before it runs, or the solver's path takes them as they were.

The first two are presentation only; the stacks too, except that a flag a layer names counts as read. The minigame's
flags are logic: the validator, the puzzle graph and the lint see them.

**For the TypeScript of a project**, additions only: the types `StackDef` and `MinigameEnd`, `MinigameCtx.flags`,
`MinigameOutcome.flags`, and a third, optional argument to the presenter's `minigame(id, params, io)`. A session file
records a minigame's flags beside its result (`mgf`); the sessions of 4.7.4 replay as they were.

**For a Studio Server**, nothing to configure: the sign-in library moves to `openid-client@6.9.1` (`oauth4webapi@3.8.9`),
in its versioned lock.

**Supported versions**: from 4.8.0, 4.7 gets no fix, security fixes included; upgrade to 4.8. The windows promised
before 4.7.0 keep their dates ([Stability and support](start.stability.md#versions)).

**For contributors**, Biome 2.6.9, Vitest 5.1.2, knip 6.48.0 and fast-check 4.11.0: run `npm ci`. The 135 mutation
exemptions were read again against the changes since 4.7.0 and are due again at 4.9.0, and the total branches coverage
floor rose to 71. [`CHANGELOG.md`](../../CHANGELOG.md) has each change.
