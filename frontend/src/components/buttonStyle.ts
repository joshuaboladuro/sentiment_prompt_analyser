const SHAPE =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";

export const BUTTON = `${SHAPE} bg-ink text-page hover:opacity-85`;

export const QUIET_BUTTON = `${SHAPE} bg-sunken text-ink hover:bg-track`;

/** For a button that is only an icon. Its name goes in the label or in hidden text. */
export const ICON_BUTTON =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-sunken hover:text-ink disabled:opacity-40";
