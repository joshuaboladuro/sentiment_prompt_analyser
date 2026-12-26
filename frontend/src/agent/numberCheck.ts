const FIGURE = /\d+(?:,\d{3})*(?:\.\d+)?%?/g;

interface Figure {
  written: string;
  value: number;
  decimals: number;
}

function figuresIn(text: string): Figure[] {
  return (text.match(FIGURE) ?? []).map((written) => {
    const digits = written.replace(/[,%]/g, "");
    return {
      written,
      value: Number(digits),
      decimals: digits.split(".")[1]?.length ?? 0,
    };
  });
}

/** Whole numbers are left out, because a model may fairly count sentences or number a list. */
function looksMeasured({ written, decimals }: Figure): boolean {
  return decimals > 0 || written.endsWith("%");
}

/**
 * Finds the scores and percentages in an answer that appear in none of the sources, allowing
 * for rounding and for a percentage written as a fraction of one. A language model is told not
 * to make figures up, but only a check like this shows when it has.
 */
export function unmeasuredFigures(answer: string, sources: string[]): string[] {
  const measured = sources.flatMap(figuresIn).map(({ value }) => value);
  const unmeasured = figuresIn(answer)
    .filter(looksMeasured)
    .filter(({ value, decimals }) => {
      const halfStep = 0.5 * 10 ** -decimals + 1e-9;
      return !measured.some((source) =>
        [source, source / 100].some((known) => Math.abs(known - value) <= halfStep),
      );
    });
  return [...new Set(unmeasured.map(({ written }) => written))];
}
