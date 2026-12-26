import { describeNegation } from "@/analysis/negation";
import { rounded } from "./rounded";

/** Two sentences, how close the app finds them and how alike people said they were, from 0 to 5. */
export interface RatedPair {
  closeness: number;
  rating: number;
}

/** Two sentences people said make the same point or opposite ones. */
export interface JudgedPair {
  first: string;
  second: string;
  closeness: number;
}

/** Where a pair looks close enough to pass for the same point. */
export const LOOKS_CLOSE = 0.8;
/** The lower edge of each band of closeness the ratings are averaged over. */
const BANDS = [0.8, 0.6, 0.4, -1];

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** The place of each value in order, counting from 0. Equal values share the average place. */
export function ranks(values: number[]): number[] {
  const sorted = values.toSorted((a, b) => a - b);
  const placeOf = new Map(
    values.map((value) => [value, (sorted.indexOf(value) + sorted.lastIndexOf(value)) / 2]),
  );
  return values.map((value) => placeOf.get(value)!);
}

/** Spearman's correlation: 1 when both put the pairs in the same order, 0 when they are unrelated. */
export function rankCorrelation(pairs: RatedPair[]): number {
  const closeness = ranks(pairs.map((pair) => pair.closeness));
  const ratings = ranks(pairs.map((pair) => pair.rating));
  const middle = mean(closeness);
  const product = (a: number[], b: number[]) =>
    a.reduce((sum, value, index) => sum + (value - middle) * (b[index] - middle), 0);
  return rounded(
    product(closeness, ratings) /
      Math.sqrt(product(closeness, closeness) * product(ratings, ratings)),
  );
}

/** The average rating people gave to the pairs in each band of closeness, closest first. */
export function ratingByCloseness(pairs: RatedPair[]) {
  return BANDS.map((from, index) => {
    const below = BANDS[index - 1] ?? Infinity;
    const inBand = pairs.filter(({ closeness }) => closeness >= from && closeness < below);
    return { from, pairs: inBand.length, rating: rounded(mean(inBand.map((pair) => pair.rating))) };
  });
}

/** How often a pair looks close, and how often the note about a word like "not" shows. */
export function scorePairs(pairs: JudgedPair[]) {
  const share = (test: (pair: JudgedPair) => boolean) =>
    rounded(pairs.filter(test).length / pairs.length);
  return {
    pairs: pairs.length,
    looksClose: share(({ closeness }) => closeness >= LOOKS_CLOSE),
    noted: share(({ first, second }) => describeNegation(first, second) !== null),
  };
}
