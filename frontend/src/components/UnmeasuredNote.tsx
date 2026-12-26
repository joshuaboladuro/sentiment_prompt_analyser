/** Warns about figures a language model put in its answer without measuring them. */
export function UnmeasuredNote({ figures }: { figures: string[] }) {
  if (figures.length === 0) return null;
  return (
    <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <span className="font-semibold">Not measured:</span> {figures.join(", ")}. The model wrote
      this without a step above to back it up, so do not rely on it.
    </p>
  );
}
