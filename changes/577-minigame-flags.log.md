## flags in and out of a minigame

Clever Onboarding's Brest scene has an avatar builder that starts from the hero chosen (`heros`) and the avatar's
current layers, and stores nine choices in flags that a stacked image (#575) draws; its CFP builder shows only the
cards the nine mission flags earned. A minigame had params (static, from the content) and a result, nothing else.

`{ minigame, reads?: Id[], writes?: Id[] }`, declared on the command rather than on the minigame: the same minigame can
serve two scenes with other flags, and the validator, the graph and the replay see the lists in the content.
`core/minigame-io.ts` (pure): `minigameInputs` (the values of both lists, an unset flag absent), `isFlagValue`,
`minigameWrites` (the declared flags among the values, never `minigame.*`, each a string, a finite number or a
boolean). The handler gives `io` only when the command names flags (a command without them calls the presenter as
before, records nothing new), sets the kept values with `set` (the journal says `flagChanged`) before the result, and
adds them to the solver's reads and writes. `SessionRuntime.minigame` passes `io.flags` to the presenter, keeps
`out.flags` to `writes`, records them in `SessionEntry.mgf` aligned with `mg` (null for a minigame without lists), and
on a replay takes the recorded values through `minigameWrites` again (an undeclared value fed back is left out). The
DOM presenter puts a copy in `MinigameCtx.flags` and returns `{ result, flags }` from what `run` resolved with
(`Minigame.run` now `Promise<void | MinigameEnd>`, additive). Validator: `validate/minigame-flags.ts`
(`minigameChecks`, which takes the unknown-minigame check too, so `validate.ts` stays at its cap). Puzzle graph:
`reads` edges from the read flags, `produces` edges to the written ones; `monotonicThings` counts written flags as
never monotonic; the objectives check counts them as set. Studio: two lists of flag ids. No fingerprint field: the
command is in the IR as written, so only a game using the lists changes its hash. Tested in
`tests/minigame-flags.test.ts` (values given, set, filtered, recorded, replayed and filtered again, no lists as before,
headless, validator, graph and lint) and `tests/dom/minigame-flags.test.ts` (`ctx.flags` and the values after a win
and a skip, in the player); checked in Chrome at 844 x 390 on the demo with a temporary two-face builder.

→ next: Clever Onboarding applies it as a patch for the avatar and CFP minigames.
