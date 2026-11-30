// My own Kociemba two-phase coordinates, move tables and pruning tables.
// Written from the public two-phase algorithm: the cube is tracked by small
// coordinates (corner/edge orientation, slice and permutation coordinates) and
// the search reads distances from pruning tables built by breadth-first search.
// Every table is generated at runtime from the cube model, so the repository
// ships no lookup data at all.

import { Cube, BASIC } from './cubie.mjs';

// ---------------------------------------------------------------- combinatorics

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const cnk = (n, k) => {
  if (n < k || k < 0) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) { s *= i; s /= j; }
  return s;
};

/** Rank of a k-subset (increasing positions) in colex order: sum C(e, i+1). */
function combRank(pos) {
  let r = 0;
  for (let i = 0; i < pos.length; i++) r += cnk(pos[i], i + 1);
  return r;
}

/** The k-subset of {0..n-1} with colex rank r, increasing. */
function combUnrank(r, k) {
  const out = new Array(k);
  let rem = r;
  for (let i = k; i >= 1; i--) {
    let e = i - 1;
    while (cnk(e + 1, i) <= rem) e++;
    out[i - 1] = e;
    rem -= cnk(e, i);
  }
  return out;
}

/** Lehmer rank of a permutation (array of distinct 0..k-1 values). */
function permRank(order) {
  const k = order.length;
  let r = 0;
  const used = new Array(k).fill(false);
  for (let i = 0; i < k; i++) {
    let c = 0;
    for (let v = 0; v < order[i]; v++) if (!used[v]) c++;
    r += c * FACT[k - 1 - i];
    used[order[i]] = true;
  }
  return r;
}

/** The permutation of 0..k-1 with Lehmer rank r. */
function permUnrank(r, k) {
  const pool = Array.from({ length: k }, (_, i) => i);
  const out = new Array(k);
  for (let i = 0; i < k; i++) {
    const f = FACT[k - 1 - i];
    const idx = Math.floor(r / f);
    r -= idx * f;
    out[i] = pool.splice(idx, 1)[0];
  }
  return out;
}

// ---------------------------------------------------------------- coordinates

// Corner orientation: base-3 digits of co[0..6]; co[7] is forced by the sum.
const twistGet = (c) => {
  let v = 0;
  for (let i = 0; i < 7; i++) v = 3 * v + c.co[i];
  return v;
};
const twistSet = (c, v) => {
  let sum = 0;
  for (let i = 6; i >= 0; i--) { c.co[i] = v % 3; sum += c.co[i]; v = Math.floor(v / 3); }
  c.co[7] = (3 - (sum % 3)) % 3;
  c.cp = [0, 1, 2, 3, 4, 5, 6, 7];
};

// Edge orientation: base-2 digits of eo[0..10]; eo[11] is forced by the sum.
const flipGet = (c) => {
  let v = 0;
  for (let i = 0; i < 11; i++) v = 2 * v + c.eo[i];
  return v;
};
const flipSet = (c, v) => {
  let sum = 0;
  for (let i = 10; i >= 0; i--) { c.eo[i] = v % 2; sum += c.eo[i]; v = Math.floor(v / 2); }
  c.eo[11] = (2 - (sum % 2)) % 2;
  c.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
};

// Slice coordinate FRtoBR: which 4 edge positions hold the slice edges
// (FR, FL, BL, BR = pieces 8..11) and in which order. The combination rank is
// reversed so the slice positions {8,9,10,11} rank 0: in the phase-1 subgroup
// the value is then just the permutation, 0..23.
const N_SLICE_COMB = 495;
const sliceGet = (c) => {
  const pos = [];
  const pieces = [];
  for (let p = 0; p < 12; p++) if (c.ep[p] >= 8) { pos.push(p); pieces.push(c.ep[p] - 8); }
  return (N_SLICE_COMB - 1 - combRank(pos)) * 24 + permRank(pieces);
};
const sliceSet = (c, v) => {
  const comb = Math.floor(v / 24);
  const perm = v % 24;
  const pos = combUnrank(N_SLICE_COMB - 1 - comb, 4);
  const order = permUnrank(perm, 4);
  c.ep = new Array(12).fill(-1);
  for (let i = 0; i < 4; i++) c.ep[pos[i]] = 8 + order[i];
  c.eo = new Array(12).fill(0);
};

// Corner permutation of URF..DLF (pieces 0..5) among the 8 corner positions.
const corner6Get = (c) => {
  const pos = [];
  const pieces = [];
  for (let p = 0; p < 8; p++) if (c.cp[p] >= 0 && c.cp[p] <= 5) { pos.push(p); pieces.push(c.cp[p]); }
  return combRank(pos) * 720 + permRank(pieces);
};
const corner6Set = (c, v) => {
  const comb = Math.floor(v / 720);
  const perm = v % 720;
  const pos = combUnrank(comb, 6);
  const order = permUnrank(perm, 6);
  c.cp = new Array(8).fill(-1);
  for (let i = 0; i < 6; i++) c.cp[pos[i]] = order[i];
  c.co = new Array(8).fill(0);
};

// Edge permutation of UR..DF (pieces 0..5). Only meaningful in the phase-1
// subgroup, where the six pieces sit in the eight U/D positions (value <20160).
const edge6Get = (c) => {
  const pos = [];
  const pieces = [];
  for (let p = 0; p < 12; p++) if (c.ep[p] >= 0 && c.ep[p] <= 5) { pos.push(p); pieces.push(c.ep[p]); }
  return combRank(pos) * 720 + permRank(pieces);
};
const edge6Set = (c, v) => {
  const comb = Math.floor(v / 720);
  const perm = v % 720;
  const pos = combUnrank(comb, 6);
  const order = permUnrank(perm, 6);
  c.ep = new Array(12).fill(-1);
  for (let i = 0; i < 6; i++) c.ep[pos[i]] = order[i];
  c.eo = new Array(12).fill(0);
};

// Edge permutation of UR, UF, UL (pieces 0..2) / UB, DR, DF (pieces 3..5).
const edge3Get = (c, lo) => {
  const pos = [];
  const pieces = [];
  for (let p = 0; p < 12; p++) if (c.ep[p] >= lo && c.ep[p] <= lo + 2) { pos.push(p); pieces.push(c.ep[p] - lo); }
  return combRank(pos) * 6 + permRank(pieces);
};
const edge3Set = (c, v, lo) => {
  const comb = Math.floor(v / 6);
  const perm = v % 6;
  const pos = combUnrank(comb, 3);
  const order = permUnrank(perm, 3);
  c.ep = new Array(12).fill(-1);
  for (let i = 0; i < 3; i++) c.ep[pos[i]] = lo + order[i];
  c.eo = new Array(12).fill(0);
};

/** Corner parity: inversions of cp mod 2. */
const parityGet = (c) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (c.cp[j] > c.cp[i]) s++;
  return s % 2;
};

// ---------------------------------------------------------------- move tables

const N_TWIST = 2187;
const N_FLIP = 2048;
const N_SLICE = 11880;
const N_CORNER6 = 20160;
const N_EDGE6 = 20160;
const N_EDGE3 = 1320;

/** Builds a move table: for each coordinate value, the value after each move. */
function moveTable(size, set, get) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  for (let i = 0; i < size; i++) {
    set(cube, i);
    for (let f = 0; f < 6; f++) {
      for (let p = 0; p < 3; p++) {
        cube.turn(f * 3);
        table[i * 18 + f * 3 + p] = get(cube);
      }
      cube.turn(f * 3); // fourth quarter turn restores the set state
    }
  }
  return table;
}

/** Merges the two 3-edge coordinates into the 6-edge coordinate (phase 2). */
function buildMerge() {
  const merge = new Int32Array(336 * 336);
  const a = new Cube();
  const b = new Cube();
  for (let x = 0; x < 336; x++) {
    for (let y = 0; y < 336; y++) {
      edge3Set(a, x, 0);
      edge3Set(b, y, 3);
      let bad = false;
      for (let p = 0; p < 12; p++) {
        if (a.ep[p] !== -1) {
          if (b.ep[p] !== -1) { bad = true; break; }
          b.ep[p] = a.ep[p];
        }
      }
      merge[x * 336 + y] = bad ? -1 : edge6Get(b);
    }
  }
  return merge;
}

// ---------------------------------------------------------------- pruning tables

/** Breadth-first distances from 0 over `moves`, via a queue (each state once). */
function pruningTable(size, moves, next) {
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  queue[tail++] = 0;
  let done = 1;
  while (head < tail) {
    const i = queue[head++];
    const d = table[i] + 1;
    for (let k = 0; k < moves.length; k++) {
      const j = next(i, moves[k]);
      if (table[j] === 255) {
        table[j] = d;
        queue[tail++] = j;
        if (++done === size) return table;
      }
    }
  }
  return table;
}

const ALL18 = Array.from({ length: 18 }, (_, m) => m);
// Phase 2 moves: U, U2, U', R2, F2, D, D2, D', L2, B2.
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const PARITY_MOVE = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
];

/** Builds every table once. Returns {move, prune, merge}. */
export function initTables() {
  const t0 = Date.now();
  const twist = moveTable(N_TWIST, twistSet, twistGet);
  const flip = moveTable(N_FLIP, flipSet, flipGet);
  const slice = moveTable(N_SLICE, sliceSet, sliceGet);
  const corner6 = moveTable(N_CORNER6, corner6Set, corner6Get);
  const edge6 = moveTable(N_EDGE6, edge6Set, edge6Get);
  const edge3a = moveTable(N_EDGE3, (c, v) => edge3Set(c, v, 0), (c) => edge3Get(c, 0));
  const edge3b = moveTable(N_EDGE3, (c, v) => edge3Set(c, v, 3), (c) => edge3Get(c, 3));
  const merge = buildMerge();
  const move = { twist, flip, slice, corner6, edge6, edge3a, edge3b };
  const t1 = Date.now();

  // Phase 1: distance to the subgroup, from (twist, slice) and (flip, slice).
  // A move's effect on the slice combination depends only on the combination,
  // so the representative value slice*24 (permutation 0) is exact.
  const sliceTwist = pruningTable(N_SLICE_COMB * N_TWIST, ALL18, (i, m) => {
    const sl = i % N_SLICE_COMB;
    const tw = (i / N_SLICE_COMB) | 0;
    return twist[tw * 18 + m] * N_SLICE_COMB + ((slice[sl * 24 * 18 + m] / 24) | 0);
  });
  const sliceFlip = pruningTable(N_SLICE_COMB * N_FLIP, ALL18, (i, m) => {
    const sl = i % N_SLICE_COMB;
    const fl = (i / N_SLICE_COMB) | 0;
    return flip[fl * 18 + m] * N_SLICE_COMB + ((slice[sl * 24 * 18 + m] / 24) | 0);
  });
  // Phase 2: distance to solved inside the subgroup, from (corner6, slice
  // permutation) and (edge6, slice permutation), each with corner parity.
  // In the subgroup the slice value is 0..23 (the permutation alone).
  const cornerPrune = pruningTable(24 * N_CORNER6 * 2, MOVES2, (i, m) => {
    const parity = i % 2;
    const sl = ((i / 2) | 0) % 24;
    const c6 = (i / 48) | 0;
    return (corner6[c6 * 18 + m] * 24 + slice[sl * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  const edgePrune = pruningTable(24 * N_EDGE6 * 2, MOVES2, (i, m) => {
    const parity = i % 2;
    const sl = ((i / 2) | 0) % 24;
    const e6 = (i / 48) | 0;
    return (edge6[e6 * 18 + m] * 24 + slice[sl * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  const t2 = Date.now();
  const prune = { sliceTwist, sliceFlip, cornerPrune, edgePrune };
  return { move, prune, merge, ms: { moveTables: t1 - t0, pruneTables: t2 - t1 } };
}

export { twistGet, flipGet, sliceGet, corner6Get, edge6Get, edge6Set, edge3Get, parityGet, N_SLICE_COMB, MOVES2, PARITY_MOVE };
