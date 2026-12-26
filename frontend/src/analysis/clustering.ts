import { similarity } from "./search";

/** The similarity of every message to every other, as one flat table. */
export function similarityTable(embeddings: number[][]): Float32Array {
  const count = embeddings.length;
  const table = new Float32Array(count * count);
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      table[a * count + b] = table[b * count + a] = similarity(embeddings[a], embeddings[b]);
    }
  }
  return table;
}

/**
 * Average linkage clustering: every message starts alone and the two closest groups merge, for
 * as long as they are alike enough. Answers with the groups as they stood at each line, the
 * strictest line first. A lower line only carries on merging, so one pass serves them all.
 */
export function groupsAtEachLine(
  table: Float32Array,
  count: number,
  lines: number[],
): number[][][] {
  const groups: (number[] | null)[] = Array.from({ length: count }, (_, position) => [position]);
  // Starts as the similarity between messages and becomes the average between groups as they merge.
  const between = table.slice();

  // Comparing every pair again after every merge froze the page on a thousand messages. Each
  // group remembers the closest group after it instead, and a merge only disturbs a few of those.
  const partner = Int32Array.from(groups, (_, group) => closestAfter(groups, between, group));
  const mergeClosest = (a: number) => {
    const b = partner[a];
    merge(groups, between, a, b);
    partner[b] = -1;
    for (let group = 0; group < b; group++) {
      if (!groups[group]) continue;
      if (group === a || partner[group] === a || partner[group] === b) {
        partner[group] = closestAfter(groups, between, group);
      } else if (group < a && isCloser(between, count, group, a, partner[group])) {
        partner[group] = a;
      }
    }
  };

  return lines.map((line) => {
    for (;;) {
      const closest = groupWithClosestPartner(partner, between);
      if (closest === -1 || between[closest * count + partner[closest]] < line) break;
      mergeClosest(closest);
    }
    return groups.filter((group) => group !== null);
  });
}

/** The group after this one that it is closest to, the earliest on a tie, or -1 when none is left. */
function closestAfter(groups: (number[] | null)[], between: Float32Array, group: number): number {
  const count = groups.length;
  let closest = -1;
  for (let other = group + 1; other < count; other++) {
    if (!groups[other]) continue;
    if (closest === -1 || between[group * count + other] > between[group * count + closest]) {
      closest = other;
    }
  }
  return closest;
}

/** The first group of the closest pair, the earliest on a tie, or -1 when no pair is left. */
function groupWithClosestPartner(partner: Int32Array, between: Float32Array): number {
  const count = partner.length;
  let closest = -1;
  for (let group = 0; group < count; group++) {
    if (partner[group] === -1) continue;
    if (
      closest === -1 ||
      between[group * count + partner[group]] > between[closest * count + partner[closest]]
    ) {
      closest = group;
    }
  }
  return closest;
}

/** Whether a candidate should replace the current partner of a group, the earlier one on a tie. */
function isCloser(
  between: Float32Array,
  count: number,
  group: number,
  candidate: number,
  current: number,
): boolean {
  const offered = between[group * count + candidate];
  const held = between[group * count + current];
  return offered > held || (offered === held && candidate < current);
}

/** Folds group b into group a. The new average to any other group is the size weighted mean. */
function merge(groups: (number[] | null)[], between: Float32Array, a: number, b: number): void {
  const count = groups.length;
  const first = groups[a]!;
  const second = groups[b]!;
  const size = first.length + second.length;
  for (let other = 0; other < count; other++) {
    if (!groups[other] || other === a || other === b) continue;
    const average =
      (first.length * between[a * count + other] + second.length * between[b * count + other]) /
      size;
    between[a * count + other] = between[other * count + a] = average;
  }
  groups[a] = first.concat(second);
  groups[b] = null;
}

/**
 * How well a set of groups fits the messages, from -1 to 1. A message counts for more the closer
 * it is to its own group than to the next nearest one, and a message left out counts as nothing.
 * This is the silhouette score. With fewer than two groups there is nothing to compare, so 0.
 */
export function fit(groups: number[][], table: Float32Array, count: number): number {
  if (groups.length < 2) return 0;
  const distance = (member: number, group: number[], size: number) =>
    1 - group.reduce((sum, other) => sum + table[member * count + other], 0) / size;

  let total = 0;
  for (const own of groups) {
    for (const member of own) {
      // The table holds 0 for a message beside itself, so only the size has to leave it out.
      const inside = distance(member, own, own.length - 1);
      const outside = Math.min(
        ...groups
          .filter((group) => group !== own)
          .map((group) => distance(member, group, group.length)),
      );
      total += (outside - inside) / Math.max(inside, outside, Number.EPSILON);
    }
  }
  return total / count;
}
