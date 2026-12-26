export function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1)}s`;
}

/** A single answer costs a tiny part of a cent, so prices are shown per thousand answers. */
export function formatDollars(dollars: number): string {
  return `$${(dollars * 1000).toFixed(2)}`;
}
