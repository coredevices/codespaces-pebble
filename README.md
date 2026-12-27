## Pebble app UUID

The container's `postCreateCommand` replaces the template UUID in
`myfirstproject/package.json` with a random UUID in each new Codespace,
after any shared prebuild. Keep this change
with your project so future Codespaces and app updates use the same ID.
Rebuilding the container preserves an existing custom UUID.

To give a copy of the app its own identity, run `npm run regenerate-uuid`
from `myfirstproject` in the Codespaces terminal. Pebble treats the result
as a separate app. For local setup, `node scripts/uuid.cjs` performs the
same one-time initialization as Codespaces.

Run the UUID regression test from that directory with
`node --test scripts/uuid.test.cjs`.
