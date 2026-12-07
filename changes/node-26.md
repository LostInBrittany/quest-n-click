### Changes

- **CI runs the unit suite on Node 26** (next): Node 26 has been the LTS since October 2026, the Node a new install
  from nodejs.org gets, so the pull request job that ran the unit suite on Node 24 runs it on Node 26 now (`node-26`,
  gate `node26` in `tools/ci-plan.ts`), and the candidate installs the release archives on Ubuntu with Node 26 too,
  moving a game of the previous release to them, beside the Node 24 line that moves one from 4.1.17. The floor stays
  Node 22.12 (`engines`, `.nvmrc`) until Node 22's end of life, April 2027.
