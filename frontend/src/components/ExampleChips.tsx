import type { Example } from "./examples";

interface Props {
  examples: Example[];
  label: string;
  onPick: (text: string) => void;
}

export function ExampleChips({ examples, label, onPick }: Props) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {examples.map(({ name, text }) => (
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
