### Changes

- **Images stacked from the player's choices (next, #575)**: `stacks` in `game.ts` names images made of layers whose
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

### Release

Images can be stacked from layers named by flags, so a player-made avatar shows in the bag, on a portrait or on a prop without a single image made in advance.

### Release (fr)

Une image peut être empilée à partir de calques nommés par des drapeaux, pour qu'un avatar composé par le joueur s'affiche dans le sac, sur un portrait ou sur un accessoire sans aucune image faite à l'avance.
