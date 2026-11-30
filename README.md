# rubiks-cube-solver-01-run-20261129-entry

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/bsnpg/rubiks-cube-solver-01-run-20261129-entry/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/bsnpg/rubiks-cube-solver-01-run-20261129-entry/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

**A Rubik's Cube solver that beats the house baseline.** One program answers
a set of 10 scrambled cubes, each in at most 22 moves, inside the 60-second
wall — and it does it by searching longer and smarter than the house
two-phase solver, not by caching answers.

- Herbert Kociemba's two-phase algorithm, implemented from the algorithm's
  published description: phase 1 into the half-turn subgroup, phase 2 inside it
- Both phases are iterative-deepening A* over Kociemba coordinates (corner
  twist, edge flip, slice position, two six-piece permutation coordinates),
  guided by pruning tables built at startup
- Fixed node budget per cube (30,000,000 nodes), never the wall clock — two
  runs write byte-identical solutions
- Pure Node, no dependencies, no network, no subprocess

## Score (practice set, official scorer)

| | moves (mean) | score |
|---|---:|---:|
| House baseline (two-phase 1.0.0) | 21.8 | 564,967 |
| This solver (20M nodes/cube) | 19.6 | 658,015 |

Per-cube moves on practice: 16, 21, 20, 21, 19, 20, 20, 19, 20, 20. Every
solution verified against the kit's checker. Whole-set wall about 13 seconds,
well inside a third of the 60-second budget.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` reads `/input/<id>/cube.txt` (or `MAKEFUN_INPUT_DIR`) and writes
`/output/<id>/solution.txt` (or `MAKEFUN_OUTPUT_DIR`) for every cube.

## Files

- `main.ts` — entrypoint: reads the cubes, solves each, writes the answers
- `cubie.mjs` — the cube model (corner/edge permutation and orientation)
- `coords.mjs` — Kociemba coordinates, move tables and pruning tables
- `search.mjs` — the two-phase iterative-deepening A* search

## Bounty

Built for make.fun's
[Build the best Rubik's Cube solver](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
bounty ($175 USDC, 50 paid places). MIT licensed.
