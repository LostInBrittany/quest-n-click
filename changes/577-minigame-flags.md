### Changes

- **A minigame reads and writes the flags its command names (next, #577)**: `{ minigame: 'avatar', reads: ['heros'],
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

### Release

A minigame can read story flags and write the ones its command names, so an avatar builder or a deck of earned cards works with the story.

### Release (fr)

Un mini-jeu peut lire des drapeaux de l’histoire et écrire ceux que sa commande nomme : un atelier d’avatar ou un jeu de cartes gagnées travaille avec l’histoire.
