// My own two-phase search (Kociemba's algorithm, public): phase 1 by iterative
// deepening to the subgroup <U, D, R2, F2, L2, B2>, then for each phase-1
// solution phase 2 inside the moves left. Deterministic: it counts search
// nodes, never the wall clock. Keeps searching after its first solution for
// shorter ones until the node budget is spent.

import { twistGet, flipGet, sliceGet, corner6Get, edge6Get, edge3Get, parityGet, N_SLICE_COMB, MOVES2, PARITY_MOVE } from './coords.mjs';

// Moves allowed after a move of face f (no face twice running; opposite faces
// only in the order U D, R L, F B). last = 6 means "no previous move".
const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let face = 0; face < 6; face++) {
    if (last === 6 || (face !== last && face !== last - 3)) {
      for (let p = 0; p < 3; p++) out.push(face * 3 + p);
    }
  }
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) =>
  Int8Array.from(MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3))));
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;

/**
 * Shortest solution of `cube` the search finds within maxLength moves and the
 * node budget. {moves, nodes}; moves is null when none fits. With a node
 * budget of 0 it returns the first solution only (cubejs's solve behaviour).
 */
export function solve(cube, T, { maxLength = 22, nodes = Infinity } = {}) {
  const { twist, flip, slice, corner6, edge6, edge3a, edge3b } = T.move;
  const { sliceTwist, sliceFlip, cornerPrune, edgePrune } = T.prune;
  const { merge } = T;

  const flip0 = flipGet(cube);
  const twist0 = twistGet(cube);
  const slice0 = sliceGet(cube);
  const sliceComb0 = (slice0 / 24) | 0;
  const parity0 = parityGet(cube);
  const corner60 = corner6Get(cube);
  const edge3a0 = edge3Get(cube, 0);
  const edge3b0 = edge3Get(cube, 3);

  const path = new Int8Array(64);
  let best = null;
  let bestLen = maxLength + 1;
  let spent = 0;
  let stop = false;

  const dist1 = (fl, tw, sl) =>
    Math.max(sliceFlip[N_SLICE_COMB * fl + sl], sliceTwist[N_SLICE_COMB * tw + sl]);
  const dist2 = (e6, c6, fr, pa) =>
    Math.max(
      edgePrune[(24 * e6 + fr) * 2 + pa],
      cornerPrune[(24 * c6 + fr) * 2 + pa],
    );

  function phase2(depth, togo, e6, c6, fr, pa, last) {
    if (++spent > nodes) { stop = true; return false; }
    if (togo === 0) return dist2(e6, c6, fr, pa) === 0;
    if (dist2(e6, c6, fr, pa) > togo) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, edge6[e6 * 18 + m], corner6[c6 * 18 + m], slice[fr * 18 + m], PARITY_MOVE[pa][m], (m / 3) | 0)) return true;
      if (stop) return false;
    }
    return false;
  }

  function startPhase2(d1) {
    let c6 = corner60;
    let fr = slice0;
    let pa = parity0;
    let e3a = edge3a0;
    let e3b = edge3b0;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      c6 = corner6[c6 * 18 + m];
      fr = slice[fr * 18 + m];
      pa = PARITY_MOVE[pa][m];
      e3a = edge3a[e3a * 18 + m];
      e3b = edge3b[e3b * 18 + m];
    }
    const e6 = merge[e3a * 336 + e3b];
    if (e6 < 0) return;
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    const d2min = dist2(e6, c6, fr, pa);
    for (let d2 = d2min; d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, e6, c6, fr, pa, last)) {
        best = Array.from(path.subarray(0, d1 + d2));
        bestLen = d1 + d2;
        return;
      }
      if (stop) return;
    }
  }

  function phase1(depth, togo, fl, tw, sl, last) {
    if (++spent > nodes) { stop = true; return; }
    if (togo === 0) {
      if (dist1(fl, tw, sl) === 0 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) startPhase2(depth);
      return;
    }
    if (dist1(fl, tw, sl) > togo) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      phase1(depth + 1, togo - 1, flip[fl * 18 + m], twist[tw * 18 + m], (slice[sl * 24 * 18 + m] / 24) | 0, (m / 3) | 0);
      if (stop) return;
    }
  }

  for (let d1 = 0; d1 < bestLen && !stop; d1++) phase1(0, d1, flip0, twist0, sliceComb0, 6);
  return { moves: best, nodes: Math.min(spent, nodes) };
}
