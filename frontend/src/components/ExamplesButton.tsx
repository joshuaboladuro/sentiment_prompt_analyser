import { FileText } from "lucide-react";
import { QUIET_BUTTON } from "./buttonStyle";

interface Props {
  disabled?: boolean;
  onClick: () => void;
}

export function ExamplesButton({ disabled, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Use made up examples"
      title="Use made up examples"
      className={QUIET_BUTTON}
    >
      <FileText size={16} aria-hidden />
      Examples
    </button>
  );
}
