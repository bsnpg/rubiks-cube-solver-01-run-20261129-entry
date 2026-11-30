// My own 3x3x3 cubie model for the Rubik's Cube solver entry.
// Written from the standard Kociemba cubie model (public algorithm): 8 corners,
// 12 edges, each with a permutation and an orientation. A move is a face letter
// (U R F D L B) for a clockwise quarter turn seen looking at that face, with 2
// for a half turn or ' for a counter-clockwise quarter turn (half-turn metric).
// The facelet string is Kociemba's order: faces U, R, F, D, L, B, nine facelets
// each, read row by row as the face is seen from outside, U up for R/F/L/B.

export const FACES = 'URFDLB';

// Corners URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB; edges UR, UF, UL, UB, DR, DF,
// DL, DB, FR, FL, BL, BR. A move's cp/ep say which piece sits at each position
// after the move (new[position] = old[table[position]]); co/eo are the
// orientation deltas added at each position, mod 3 for corners, mod 2 for edges.
export const BASIC = Object.freeze([
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
]);

const faceIndex = (face, n) => 9 * FACES.indexOf(face) + n - 1;
// Facelets of each corner (in the order U/D, then the two side faces) and edge.
const CORNER_FACELET = [
  [faceIndex('U', 9), faceIndex('R', 1), faceIndex('F', 3)],
  [faceIndex('U', 7), faceIndex('F', 1), faceIndex('L', 3)],
  [faceIndex('U', 1), faceIndex('L', 1), faceIndex('B', 3)],
  [faceIndex('U', 3), faceIndex('B', 1), faceIndex('R', 3)],
  [faceIndex('D', 3), faceIndex('F', 9), faceIndex('R', 7)],
  [faceIndex('D', 1), faceIndex('L', 9), faceIndex('F', 7)],
  [faceIndex('D', 7), faceIndex('B', 9), faceIndex('L', 7)],
  [faceIndex('D', 9), faceIndex('R', 9), faceIndex('B', 7)],
];
const EDGE_FACELET = [
  [faceIndex('U', 6), faceIndex('R', 2)],
  [faceIndex('U', 8), faceIndex('F', 2)],
  [faceIndex('U', 4), faceIndex('L', 2)],
  [faceIndex('U', 2), faceIndex('B', 2)],
  [faceIndex('D', 6), faceIndex('R', 8)],
  [faceIndex('D', 2), faceIndex('F', 8)],
  [faceIndex('D', 4), faceIndex('L', 8)],
  [faceIndex('D', 8), faceIndex('B', 8)],
  [faceIndex('F', 6), faceIndex('R', 4)],
  [faceIndex('F', 4), faceIndex('L', 6)],
  [faceIndex('B', 6), faceIndex('L', 4)],
  [faceIndex('B', 4), faceIndex('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

/** A cube in cubie form: cp, co (8 corners), ep, eo (12 edges). */
export class Cube {
  constructor(o) {
    this.cp = o ? o.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = o ? o.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = o ? o.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = o ? o.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  clone() {
    return new Cube(this);
  }

  cornerMultiply(m) {
    const cp = new Array(8);
    const co = new Array(8);
    for (let to = 0; to < 8; to++) {
      const from = m.cp[to];
      cp[to] = this.cp[from];
      co[to] = (this.co[from] + m.co[to]) % 3;
    }
    this.cp = cp;
    this.co = co;
    return this;
  }

  edgeMultiply(m) {
    const ep = new Array(12);
    const eo = new Array(12);
    for (let to = 0; to < 12; to++) {
      const from = m.ep[to];
      ep[to] = this.ep[from];
      eo[to] = (this.eo[from] + m.eo[to]) % 2;
    }
    this.ep = ep;
    this.eo = eo;
    return this;
  }

  /** Applies move number m (face x 3 + power: 0 quarter, 1 half, 2 counter-quarter). */
  turn(m) {
    const face = BASIC[(m / 3) | 0];
    for (let k = 0; k <= m % 3; k++) this.cornerMultiply(face).edgeMultiply(face);
    return this;
  }

  apply(moves) {
    for (const m of moves) this.turn(m);
    return this;
  }

  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }

  toFacelets() {
    const out = new Array(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++) {
      const piece = this.cp[i];
      const ori = this.co[i];
      for (let k = 0; k < 3; k++) out[CORNER_FACELET[i][(k + ori) % 3]] = CORNER_COLOR[piece][k];
    }
    for (let i = 0; i < 12; i++) {
      const piece = this.ep[i];
      const ori = this.eo[i];
      for (let k = 0; k < 2; k++) out[EDGE_FACELET[i][(k + ori) % 2]] = EDGE_COLOR[piece][k];
    }
    return out.join('');
  }

  /** Builds a cube from a 54-letter facelet string, or null when it names no cube. */
  static fromFacelets(s) {
    if (typeof s !== 'string' || s.length !== 54) return null;
    for (const ch of s) if (!FACES.includes(ch)) return null;
    for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
    const cube = new Cube();
    const seenC = new Set();
    for (let i = 0; i < 8; i++) {
      // The orientation is the facelet position holding the U/D colour.
      let ori = 0;
      while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
      if (ori === 3) return null;
      const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
      const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
      const piece = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
      if (piece < 0 || seenC.has(piece)) return null;
      seenC.add(piece);
      cube.cp[i] = piece;
      cube.co[i] = ori;
    }
    const seenE = new Set();
    for (let i = 0; i < 12; i++) {
      const a = s[EDGE_FACELET[i][0]];
      const b = s[EDGE_FACELET[i][1]];
      let piece = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
      let ori = 0;
      if (piece < 0) {
        piece = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a);
        ori = 1;
      }
      if (piece < 0 || seenE.has(piece)) return null;
      seenE.add(piece);
      cube.ep[i] = piece;
      cube.eo[i] = ori;
    }
    if (cube.toFacelets() !== s) return null;
    return cube;
  }
}

/** The name of move m (e.g. 0 -> 'U', 1 -> 'U2', 2 -> "U'"). */
export function moveName(m) {
  return FACES[(m / 3) | 0] + (m % 3 === 1 ? '2' : m % 3 === 2 ? "'" : '');
}

/** Parses a move string (tokens separated by whitespace) to move numbers, or null. */
export function parseMoves(s) {
  if (typeof s !== 'string') return null;
  const out = [];
  for (const tok of s.trim().split(/\s+/)) {
    if (tok === '') continue;
    const face = FACES.indexOf(tok[0]);
    if (face === -1 || tok.length > 2) return null;
    if (tok.length === 1) out.push(face * 3);
    else if (tok[1] === '2') out.push(face * 3 + 1);
    else if (tok[1] === "'") out.push(face * 3 + 2);
    else return null;
  }
  return out;
}
