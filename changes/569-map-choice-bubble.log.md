## a choice bubble for a crowded map pin

Clever Onboarding's map of France has cities with several places, each joining its city's pin (`joins`, 4.4.0): Brest
2, Paris 3, Nantes 4 (the Nantes host without a portrait). The row of faces widened each pin until Nantes covered
Angers and Paris covered Troyes, unreadable at 844 x 390. The child-region zoom could not help: it leads only to the
first open child region.

`MapDef.joined` (`'row' | 'bubble'`, default `'row'`), named like `pins` (a plural noun saying how a kind of thing is
drawn) after the words the docs use for these places. With `'bubble'`, `openMap` (`dom/map-view.ts`) draws a group of
two or more open places as one `button.pin.grouped` of a single face's width: one face (the host's first portrait when
the host is open, else the first open member's first portrait, else the pin icon), or one bare spot (`mark` of the
current place when the hero is there) on `hidden` / `dots`, in a `span.facewrap` with `span.count` (none on `hidden`);
the needle at its usual width; `aria-label` "<host name> (n)", `aria-haspopup="dialog"`, `aria-expanded`. A tap opens
`div.mapbubble` (role dialog, named after the host) in the map's layer, a `button.bubrow` per open member (face or pin
icon, `.name`, the news image or a "!", `.here` and `aria-current` on the current place), placed by `placeBubble` above
the pin, below when there is no room, clamped 4 px inside the layer (CSS `max-height` and scroll as a last resort). A
row closes the bubble and calls `go(id)`, the same path as a face. `trapFocus` (Escape gives the focus back to the
pin), `roving` on the rows and a capturing `pointerdown` outside close it; `draw()` and `cleanup()` close it too. The
game's Escape handler (`dom/input.ts`) closes an open bubble before the map, wherever the focus is. The validator
refuses another value (`validate/map.ts`); the presentation fingerprint takes `joined` (absent, the hash is
unchanged). Tested in `tests/dom/map-choice-bubble.test.ts` (one pin, its face, badge, "!", here, the rows, travel,
closing by tap outside, Escape in the bubble and from the game's keyboard, the single place, the list, the default,
dots and hidden, the validator); checked in Chrome at 844 x 390 on the demo with three places joined to the market
(faces and dots, closed and open).

→ next: nothing.
