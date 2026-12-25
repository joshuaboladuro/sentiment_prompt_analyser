import { QUIET_BUTTON } from "./buttonStyle";

interface Props {
  done: number;
  total: number;
  onStop: () => void;
}

export function BatchProgress({ done, total, onStop }: Props) {
  return (
    <div className="flex items-center gap-4">
      <div
        role="progressbar"
        aria-label="Messages analysed"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
      >
        <div
          className="h-full rounded-full bg-zinc-900 transition-[width] duration-200 dark:bg-zinc-100"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <button type="button" onClick={onStop} className={QUIET_BUTTON}>
        Stop here
      </button>
    </div>
  );
}
