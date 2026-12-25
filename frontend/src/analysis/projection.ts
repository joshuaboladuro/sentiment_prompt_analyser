export type Point = [x: number, y: number];

export interface Projection {
  /** Where each vector lands on the plane, in the order given and centred on the origin. */
  points: Point[];
  /** The share of the spread between the vectors that survives on the plane, from 0 to 1. */
  kept: number;
}

const ITERATIONS = 100;

/**
 * Flattens vectors onto the plane that keeps the most of their spread, which is principal
 * component analysis with two components. Each direction is found by power iteration, and it
 * starts from the row furthest from the centre so the same input always gives the same picture.
 */
export function projectToPlane(vectors: number[][]): Projection {
  const rows = centred(vectors);
  const spread = sumOfSquares(rows);
  if (spread === 0) return { points: vectors.map(() => [0, 0]), kept: 0 };

  const first = mainDirection(rows);
  const across = rows.map((row) => dot(row, first));
  rows.forEach((row, index) => addScaled(row, first, -across[index]));
  const second = mainDirection(rows);
  const up = rows.map((row) => dot(row, second));

  const points = across.map((x, index): Point => [x, up[index]]);
  const kept = points.reduce((sum, [x, y]) => sum + x * x + y * y, 0) / spread;
  return { points, kept: Math.min(kept, 1) };
}

function centred(vectors: number[][]): Float64Array[] {
  const width = vectors[0]?.length ?? 0;
  const mean = new Float64Array(width);
  for (const vector of vectors) {
    for (let index = 0; index < width; index++) mean[index] += vector[index] / vectors.length;
  }
  return vectors.map((vector) => Float64Array.from(vector, (value, index) => value - mean[index]));
}

/** The unit direction along which the rows vary most, or all zeros when they do not vary. */
function mainDirection(rows: Float64Array[]): Float64Array {
  const start = rows.reduce((furthest, row) =>
    dot(row, row) > dot(furthest, furthest) ? row : furthest,
  );
  let direction = Float64Array.from(start);
  if (!normalise(direction)) return direction;

  for (let step = 0; step < ITERATIONS; step++) {
    const next = new Float64Array(direction.length);
    for (const row of rows) addScaled(next, row, dot(row, direction));
    if (!normalise(next)) break;
    direction = next;
  }
  return direction;
}

function dot(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let index = 0; index < a.length; index++) sum += a[index] * b[index];
  return sum;
}

function sumOfSquares(rows: Float64Array[]): number {
  return rows.reduce((sum, row) => sum + dot(row, row), 0);
}

function addScaled(target: Float64Array, direction: Float64Array, scale: number): void {
  for (let index = 0; index < target.length; index++) target[index] += scale * direction[index];
}

/** Scales a vector to unit length in place. False when it is too short to have a direction. */
function normalise(vector: Float64Array): boolean {
  const length = Math.sqrt(dot(vector, vector));
  if (length < 1e-12) return false;
  for (let index = 0; index < vector.length; index++) vector[index] /= length;
  return true;
}

/**
 * Moves points into a box with a margin on every side. Both axes share one scale, so the
 * distances between points keep their proportions.
 */
export function fitToBox(points: Point[], width: number, height: number, margin: number): Point[] {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right, bottom, top] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const scale = Math.min(
    (width - 2 * margin) / (right - left || 1),
    (height - 2 * margin) / (top - bottom || 1),
  );
  return points.map(([x, y]) => [
    width / 2 + (x - (left + right) / 2) * scale,
    height / 2 - (y - (bottom + top) / 2) * scale,
  ]);
}

/** The position of the point closest to a spot, so a tap near a dot still picks it. */
export function nearestPoint(points: Point[], x: number, y: number): number {
  const distances = points.map(([px, py]) => (px - x) ** 2 + (py - y) ** 2);
  return distances.indexOf(Math.min(...distances));
}
