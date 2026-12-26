/** Ways of saying that the passages hold no answer. */
const DECLINES = [
  /\b(?:passages?|text|information)\b[^.]{0,40} (?:do|does|did)(?: not|n't)\b/,
  /(?:not|n't|never) (?:\w+ ){0,2}(?:stated|specified|mentioned|provided|given|answered|identified|addressed|named|explained|included|described)\b/,
  /\bno (?:\w+ ){0,3}(?:mention|information|passages?|answer|details?|reference|evidence)\b/,
  /(?:not|n't) (?:appear|occur|found) (?:in|within) (?:\w+ ){0,3}passages?\b/,
  /\bnone of the (?:\w+ ){0,2}passages\b/,
  /\b(?:cannot|can't) (?:be )?(?:\w+ )?(?:answer|determin|say|tell|identif|provide)/,
];

/** Whether a text says that the passages leave the question open. */
export function declines(text: string): boolean {
  const plain = text.toLowerCase().replaceAll("’", "'");
  return DECLINES.some((phrase) => phrase.test(plain));
}
