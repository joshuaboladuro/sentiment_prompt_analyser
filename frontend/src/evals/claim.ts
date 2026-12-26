import { ranks } from "./meaning";
import { rounded } from "./rounded";

export interface JudgedPair {
  /** What the app measures, higher when the two texts look alike to it. */
  score: number;
  /** Whether people hold that the two texts say the same thing. */
  same: boolean;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Hand it one pair that means the same and one that does not: how often does the first score
 * higher? Guessing gets half. It needs no cut off, so two very different scores can be compared.
 */
export function toldApart(pairs: JudgedPair[]): number {
  const places = ranks(pairs.map(({ score }) => score));
  const samePlaces = places.filter((_, index) => pairs[index].same);
  const others = pairs.length - samePlaces.length;
  const below = samePlaces.reduce((sum, place) => sum + place, 0);
  const amongThemselves = (samePlaces.length * (samePlaces.length - 1)) / 2;
  return rounded((below - amongThemselves) / (samePlaces.length * others));
}

export function summarisePairs(pairs: JudgedPair[]) {
  const scores = (same: boolean) =>
    pairs.filter((pair) => pair.same === same).map(({ score }) => score);
  return {
    toldApart: toldApart(pairs),
    averageWhenSame: rounded(mean(scores(true))),
    averageWhenOpposite: rounded(mean(scores(false))),
  };
}

/** The share of scores that fall short of a line, which the app would point out. */
export const shareBelow = (scores: number[], line: number) =>
  rounded(scores.filter((score) => score < line).length / scores.length);

export const average = (scores: number[]) => rounded(mean(scores));
