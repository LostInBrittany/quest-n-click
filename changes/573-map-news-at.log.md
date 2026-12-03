## the map's "!" placed relative to its place

On Clever Onboarding's map of France (`pins: 'dots'`), Paris' "!" floated far above the city, and between Nantes and
Angers, about 80 km apart, a "!" sat between the two dots: nobody could tell whose it was. The marker's place was fixed
in the CSS (`.pin .news`: right -35% and top -30% of the pin's box, right -5% and top -45% on dots, beside the head of
the standing hero), the same for every place.

`MapDef.newsAt` and `PlaceDef.newsAt` (`[dx, dy]`), named after the place's `news` condition, "at" rather than "pos"
because it is an offset from the place, not a position on the map. Units: the centre of the marker at the pin's anchor
(its `pos`, the host's for a joined group) plus the offset, in % of the region's image like `pos`. An offset from the
anchor means the same on `faces`, `dots` and `hidden`; one from today's spot would have meant a different thing on each.
`openMap` (`dom/map-view.ts`) takes the host place's `newsAt`, else the map's; with one, the marker is a `span.newsat` in
the map's layer (not in the pin), `left`/`top` at the anchor plus the offset, `translate(-50%, -50%)`, the width of the
marker on a one-face pin (60% of a face, 50% on bare pins), `z-index` 6 above the pins and the standing hero,
`pointer-events: none`, the `img.news` inside it bobbing as before (none under `prefers-reduced-motion`). On `dots` the
standing hero then draws no "!" beside the head. Without one, the code path is the old one, untouched. The bubble's rows
and the list keep theirs. The validator refuses a value that is not two finite numbers, on the map and on each place
(`validate/map.ts`); the presentation fingerprint takes both (absent, the hashes are unchanged); `map` is classed whole in
`ir-fields.ts`, so nothing there. Tested in `tests/dom/map-news-at.test.ts` (unset on faces, dots and hidden, the map's
value, a place's override and `[0, 0]`, a place alone, joined row and bubble, the standing hero, the list, the
validator); checked in Chrome at 844 x 390 on the demo, before and after a `newsAt` on the garden, on dots and on faces.

→ next: nothing.
