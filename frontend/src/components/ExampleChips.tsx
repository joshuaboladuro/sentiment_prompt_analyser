import { EXAMPLES } from "./examples";

export function ExampleChips({ onPick }: { onPick: (text: string) => void }) {
  return (
    <ul aria-label="Examples to try" className="flex flex-wrap gap-1.5">
      {EXAMPLES.map(({ name, text }) => (
        <li key={name}>
          <button
            type="button"
            onClick={() => onPick(text)}
            title={text}
            className="rounded-full bg-sunken px-3 py-1 text-sm text-soft transition hover:bg-track hover:text-ink"
          >
            {name}
          </button>
        </li>
      ))}
    </ul>
  );
}
