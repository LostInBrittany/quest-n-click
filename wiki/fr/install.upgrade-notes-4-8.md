# Notes de mise à jour : 4.8

Ce que la 4.8.0 a changé.

La mise à jour elle-même : [Mettre à jour](install.upgrade.md).

<a name="from-4-7-4-to-4-8-0"></a>
<!-- applies: 4.8.0.. -->

## De la 4.7.4 à la 4.8.0 « Portraits »

TODO(release) : ce qui change dans un jeu (« Rien à changer dans un jeu : il se construit, se joue et se sauvegarde comme en 4.7.4 » quand rien ne change), puis pour un hébergeur ou un mainteneur. Les entrées du CHANGELOG de la release, à réécrire pour qui met à jour :

- **The Studio Server runs on `openid-client@6.9.1` (4.8.0, refs #566)**: with `oauth4webapi@3.8.9` under it, its
  versioned lock updated with them. For contributors, `@biomejs/biome@2.6.9`, `vitest@5.1.2` and
  `@vitest/coverage-v8@5.1.2`, `knip@6.48.0`, `fast-check@4.11.0`, `@axe-core/playwright@4.14.1` and
  `@types/node@22.20.7`.
- **A choice bubble for a crowded map pin (4.8.0, #569)**: `map.joined: 'bubble'` keeps a pin whose city has several
  open places (`joins`) the size of one face, instead of a row of faces that widens and covers the pins around it. The
  pin shows one face (its own place's portrait, else the first open place's) with a badge counting the places, the "!"
  when any of them has news, and is "here" when the hero is at any of them. A tap opens a bubble beside the pin, kept
  inside the map: one row per open place (its portrait or the pin icon, its name, its "!", the current place marked),
  each a button at least 44 px tall that travels there as a face does. A tap outside, a second tap on the pin, Escape
  or the map's back button closes it; the focus goes into it and back to the pin, the arrow keys move between rows.
  With `pins: 'dots'` the pin is one dot with the badge, with `pins: 'hidden'` one transparent spot without a badge. A
  pin with one open place and the "Where to?" list are unchanged; the default, `joined: 'row'`, keeps the faces side
  by side, and the validator refuses another value. Presentation only: rules, saves and the solver do not see it.
- **The map's "!" where you want it (4.8.0, #573)**: `newsAt: [dx, dy]`, on the map (`map.newsAt`, every place) or on a
  place (`places.<id>.newsAt`, which wins), puts the news marker's centre at the place's `pos` plus that offset, in % of
  the map like `pos`, whatever the pin style: `[0, -4]` is just above the place, `[0, 0]` on it. On a crowded map or with
  `pins: 'dots'`, where the "!" floated high above its dot or between two close places, it now says whose it is. A pin
  that several places join uses its own place's value, the grouped pin of `joined: 'bubble'` included; on `dots` the
  place where the hero stands follows it too, instead of the spot beside their head. The marker keeps a one-face pin's
  size and lets taps through. Unset, the "!" stays exactly where it was; the bubble's rows and the "Where to?" list are
  unchanged. The validator wants two finite numbers. Presentation only: rules, saves and the solver do not see it.
- **Images stacked from the player's choices (4.8.0, #575)**: `stacks` in `game.ts` names images made of layers whose
  names come from flags, `'avatar/me': { layers: ['doodle/face-{avatar_face}', 'doodle/hair-{avatar_hair}-{avatar_colour}',
  'doodle/glasses-{avatar_glasses}'] }`, and the stack's id goes wherever an image id does: an item's icon, a portrait,
  a prop, a choice card, a minigame's image (API: the type `StackDef`, public). A layer is left out while one of its flags is unset, false, empty or
  `'none'`; the layers are drawn bottom first on one canvas, the first one's size. The player composes the image when it
  is shown, keeps the last 24 combinations and redraws the bag, the room and the speech when a flag changes it, so a
  player-made avatar with 100,000 combinations needs no image made in advance. `npm run assets` prepares every file a
  layer matches and keeps its full canvas (a layer is not trimmed, so layers drawn aligned stay aligned); the asset
  graph caches them wherever the stack is shown. The validator accepts a stack's id as an image and refuses a stack
  without layers, a layer that is not an image id with `{flag}` placeholders or matches no image, and a stack id that
  is also a file; a flag a layer names counts as read. Presentation only: rules, saves and the solver do not see it,
  and a game without stacks keeps its fingerprint.
- **A minigame reads and writes the flags its command names (4.8.0, #577)**: `{ minigame: 'avatar', reads: ['heros'],
  writes: ['avatar_face', 'avatar_glasses'] }` gives the minigame the current values of both lists as `ctx.flags` (a
  copy, an unset flag absent), and `run(ctx)` may resolve with `{ flags: { avatar_face: '03' } }`, after a win or a skip
  (API: the type `MinigameEnd`, `MinigameCtx.flags`, `MinigameOutcome.flags`, the presenter's `minigame(id, params, io)`).
  The engine sets only the flags listed in `writes`, each a string, a finite number or a boolean, never
  `minigame.<id>`; the values are recorded in the session beside the result (`SessionEntry.mgf`, aligned with `mg`) and
  fed back on a replay, kept to `writes` the same way. The validator refuses a list that is not flag ids, a flag named
  twice and `writes` naming `minigame.<id>`; a written flag counts as set, a flag of either list as read, and the
  puzzle graph, the lint and the objectives check see the minigame producing its written flags. The solver and a
  headless run do not play the minigame: its written flags keep their values, so a game sets their defaults before.
  A command without `reads` or `writes` behaves as before, and a game that does not use them keeps its fingerprint.
