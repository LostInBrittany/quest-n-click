### Changes

- **The map's "!" where you want it (next, #573)**: `newsAt: [dx, dy]`, on the map (`map.newsAt`, every place) or on a
  place (`places.<id>.newsAt`, which wins), puts the news marker's centre at the place's `pos` plus that offset, in % of
  the map like `pos`, whatever the pin style: `[0, -4]` is just above the place, `[0, 0]` on it. On a crowded map or with
  `pins: 'dots'`, where the "!" floated high above its dot or between two close places, it now says whose it is. A pin
  that several places join uses its own place's value, the grouped pin of `joined: 'bubble'` included; on `dots` the
  place where the hero stands follows it too, instead of the spot beside their head. The marker keeps a one-face pin's
  size and lets taps through. Unset, the "!" stays exactly where it was; the bubble's rows and the "Where to?" list are
  unchanged. The validator wants two finite numbers. Presentation only: rules, saves and the solver do not see it.

### Release

A map's news marker can be placed relative to its place, so a crowded map shows which place each "!" belongs to.

### Release (fr)

Le marqueur de nouveauté d'une carte peut être placé par rapport à son lieu, pour qu'une carte chargée montre à quel lieu appartient chaque « ! ».
