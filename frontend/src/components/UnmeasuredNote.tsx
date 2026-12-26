import type { ReactNode } from "react";

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 break-words rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      {children}
    </p>
  );
}

/** Warns about figures a language model put in its answer without measuring them. */
export function UnmeasuredNote({ figures }: { figures: string[] }) {
  if (figures.length === 0) return null;
  return (
    <Note>
      <span className="font-semibold">Not measured:</span> {figures.join(", ")}. The model wrote
      this without a step above to back it up, so do not rely on it.
    </Note>
  );
}

interface RewriteNoteProps {
  /** Whether the version in the answer was measured afterwards. */
  remeasured: boolean;
  /** The version the scores are for, when the answer gives another one that could not be measured. */
  swapped: string | null;
}

/** Warns that a language model quoted the scores of another wording than the one it settled on. */
export function RewriteNote({ remeasured, swapped }: RewriteNoteProps) {
  if (!remeasured && swapped === null) return null;
  return (
    <Note>
      <span className="font-semibold">Different wording:</span>{" "}
      {remeasured
        ? "the model changed its rewrite after measuring it. Any scores in the answer are for the earlier one, and the last step above is for the one it gives."
        : `the scores above are for “${swapped}”, which is not what the answer gives.`}
    </Note>
  );
}

/** Warns that a rewrite may sound better only because it says something else. */
export function LostPointNote() {
  return (
    <Note>
      <span className="font-semibold">Read both versions:</span> the rewrite may no longer say what
      the original does. The same point check is strict, so this is a reason to look, not a verdict.
    </Note>
  );
}
