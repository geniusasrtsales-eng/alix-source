# index-ALIX.js rebuild

The deployed `frontend-deployed/public/assets/index-ALIX.js` is a prettified
`index-CAT.js` with the ALIX patches applied. There is no component source for
it; it was produced in the 2026-11-20 agent session by running
`prettier@3.3.3 --parser babel index-CAT.js` and then mutating the result.

## Build

```sh
./scripts/alix-rebuild/build-index-alix.sh
```

1. prettifies `index-CAT.js`
2. applies `index-alix.patch` (every recorded ALIX edit, collapsed)
3. verifies `sha256 == 75008ea72d7772acda088b5cb89934ad5014a73b45d2c053aa57cf080546a7de`
4. only then writes `index-ALIX.js`

The hash check fails loudly if `index-CAT.js` or the patch changes, so this
cannot silently produce a different bundle.

## Files

- `steps/` — 78 mutation commands extracted from the session log, in order.
  Replaying them directly does not reproduce the bundle: the prettified
  snapshot was taken from an older `index-CAT.js`, so later steps assert on
  strings today's bundle no longer has. They are kept as provenance.
- `extract-alix-patches.py` — regenerates `steps/` from the session log.
- `replay.py` — experimental step replay (partial; not byte-exact).
