const FIGURES_KEPT = 10_000;

/** Keeps a share to four decimal places, so a saved result does not change with every run. */
export const rounded = (value: number) => Math.round(value * FIGURES_KEPT) / FIGURES_KEPT;
