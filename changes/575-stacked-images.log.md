## images stacked from layers named by flags

Clever Onboarding's Brest scene has the hero draw an avatar from Horacio's hand-drawn doodle layers (face, t-shirt, eyes,
mouth, eyebrows, hair, glasses, facial hair, 499 x 499, pre-aligned), the choices in flags, and wants that drawing,
not a fixed icon, in the bag, then on portraits, props and cutscene images. Over 100,000 combinations: no image made in
advance. Every image slot took a fixed id of the manifest.

`GameDef.stacks: Record<Id, StackDef>`, `StackDef = { layers: string[] }`, named once and used by id, rather than an
object in each image slot: one definition for the icon, the portrait and the prop, and no slot's type changes (every
tool that reads an image id as a string keeps working, and a game without stacks keeps its hashes). `core/stacks.ts`
(pure): `resolveStack` (a layer's `{flag}` replaced by the flag's value, the layer left out when a flag is unset,
false, empty, `'none'` or not a name), `layerMatcher` and `stackFiles` (a layer as a pattern over the image ids),
`layerFlags`, `isLayer`. `dom/stacks.ts`: `StackPainter`, which the `AssetBank` asks first (`img`, `size`): the
combination's data URL composed in a canvas (`canvasCompose`, each layer over the whole canvas, the first layer's size,
a layer that fails to load left out), cached per combination (24 kept), the stack's last image meanwhile (or a
transparent pixel), `onReady` redrawing the bag and the room; without a 2D canvas the first layer stands for it. The
bag's slots now refresh their icon's `src` when it changes under the same id, and a flag change redraws the bag when the
game has stacks. `tools/refs.ts` lists the layers (`layers`) and drops stack ids from `images`; `tools/assets.py`
globs each layer's pattern in the image sources and prepares every match untrimmed (scaled alike, so layers of one
canvas stay aligned). The asset graph replaces a stack's id by the manifest files its layers match, in every scope. The
validator (`validate/stacks.ts`): a stack's id is an image, a stack has layers, each layer is an image id with
placeholders matching a manifest image, the id is not also a file; a layer's flags count as read, and the lint's
`shownFlags` takes them. Fingerprint: `stacks` in the presentation when present; `ir-fields`: presentation. Tested in
`tests/stacks.test.ts` (resolving, matching, refs, graph, validator, flags read, fingerprint),
`tests/dom/stacked-images.test.ts` (the bag's icon, a flag change with the old image meanwhile, the cache, a blank
stack, no canvas) and `tests/stack-assets.test.ts` (assets.py, in `test:assets`); checked in Chrome at 844 x 390 on the
demo with a four-layer stack as the shell phone's icon, two combinations.

→ next: Clever Onboarding applies it as a patch for the avatar item; a per-layer `if` condition if a game needs one.
