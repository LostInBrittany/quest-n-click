### Changes

- **A choice bubble for a crowded map pin (next, #569)**: `map.joined: 'bubble'` keeps a pin whose city has several
  open places (`joins`) the size of one face, instead of a row of faces that widens and covers the pins around it. The
  pin shows one face (its own place's portrait, else the first open place's) with a badge counting the places, the "!"
  when any of them has news, and is "here" when the hero is at any of them. A tap opens a bubble beside the pin, kept
  inside the map: one row per open place (its portrait or the pin icon, its name, its "!", the current place marked),
  each a button at least 44 px tall that travels there as a face does. A tap outside, a second tap on the pin, Escape
  or the map's back button closes it; the focus goes into it and back to the pin, the arrow keys move between rows.
  With `pins: 'dots'` the pin is one dot with the badge, with `pins: 'hidden'` one transparent spot without a badge. A
  pin with one open place and the "Where to?" list are unchanged; the default, `joined: 'row'`, keeps the faces side
  by side, and the validator refuses another value. Presentation only: rules, saves and the solver do not see it.

### Release

A map whose cities hold several places can show each city as one pin of normal size that opens a choice bubble, readable on a phone.

### Release (fr)

Une carte dont les villes ont plusieurs lieux peut montrer chaque ville comme une seule épingle de taille normale qui ouvre une bulle de choix, lisible sur un téléphone.
