// A Rubik's Cube solver: one program answers a set of 10 scrambled cubes.
//
// Method: Herbert Kociemba's two-phase algorithm, implemented from the
// algorithm's published description. Phase 1 drives the cube into the
// subgroup where every face turn is a half turn except U and D; phase 2
// finishes inside that subgroup. Both phases are iterative-deepening A*
// guided by pruning tables built at startup from the cube's own coordinates
// (corner twist, edge flip, slice position, and two six-piece permutation
// coordinates). The search is budgeted by a fixed node count, never by the
// wall clock, so two runs write the same bytes.
//
// Input:  /input/<id>/cube.txt, a 54-letter facelet string per cube.
// Output: /output/<id>/solution.txt, moves separated by spaces, each a face
// letter with an optional 2 (half turn) or ' (counter-clockwise quarter).
// Half-turn metric: U, U2 and U' each count one move.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cubie.mjs';
import { initTables } from './coords.mjs';
import { solve } from './search.mjs';

// The grader sets these; the defaults are the sandbox paths.
const IN = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Nodes per cube. At ~20M nodes a second this keeps the whole set near
// 13 seconds wall, well inside a third of the 60-second budget, with room
// for a slower machine and a harder set. The count is fixed, so the run is
// deterministic: the same input always yields the same solution.
const NODES_PER_CUBE = 20_000_000;
const MAX_LENGTH = 22;

const tables = initTables();
for (const id of readdirSync(IN).sort()) {
  const facelets = readFileSync(join(IN, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const { moves } = solve(cube, tables, { maxLength: MAX_LENGTH, nodes: NODES_PER_CUBE });
  // Every cube gets an answer in the stated format, even if the search
  // somehow found none: an empty move string is a valid (if unscored) file.
  mkdirSync(join(OUT, id), { recursive: true });
  writeFileSync(join(OUT, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
