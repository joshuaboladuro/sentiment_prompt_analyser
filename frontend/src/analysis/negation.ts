const NEGATION =
  /\b(?:no|not|never|none|nobody|nothing|nowhere|neither|nor|without|cannot)\b|n['’]t\b/i;

/**
 * Says so when one of two versions has a word like "not" and the other does not. Embeddings put
 * "it was on time" and "it was not on time" close together, so similarity alone can miss a reversal.
 */
export function describeNegation(first: string, second: string): string | null {
  const inFirst = NEGATION.test(first);
  if (inFirst === NEGATION.test(second)) return null;
  const version = inFirst ? "first" : "second";
  return `Only the ${version} version has a word like "not", so check they still make the same point.`;
}
