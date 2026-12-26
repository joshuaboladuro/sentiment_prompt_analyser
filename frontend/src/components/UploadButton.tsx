import { Upload } from "lucide-react";
import type { ChangeEvent } from "react";
import { QUIET_BUTTON } from "./buttonStyle";

interface Props {
  /** Which files it takes, said to screen readers after the word on the button. */
  files: string;
  accept: string;
  disabled?: boolean;
  onFile: (file: File) => void;
}

export function UploadButton({ files, accept, disabled = false, onFile }: Props) {
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so that picking the same file again still counts as a change.
    event.target.value = "";
    if (file) onFile(file);
  };

  return (
    <label
      title={`Upload ${files}`}
      className={`${QUIET_BUTTON} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
        disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"
      }`}
    >
      <Upload size={16} aria-hidden />
      <span>
        Upload <span className="sr-only">{files}</span>
      </span>
      <input type="file" accept={accept} onChange={pick} disabled={disabled} className="sr-only" />
    </label>
  );
}
