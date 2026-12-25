import { countChanged, diffWords, type DiffToken } from "@/analysis/wordDiff";

const HEADING = "text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400";
const REMOVED = "text-zinc-500 line-through dark:text-zinc-400";
const ADDED =
  "rounded bg-indigo-100 px-0.5 font-medium text-indigo-900 no-underline dark:bg-indigo-950 dark:text-indigo-200";

function words(count: number): string {
  return count === 1 ? "1 word" : `${count} words`;
}

/** The two versions with the words that differ marked, so the change in score can be traced to them. */
export function VersionDiff({ first, second }: { first: string; second: string }) {
  const { before, after } = diffWords(first, second);

  return (
    <div className="space-y-3">
      <p className={HEADING}>
        Wording: {words(countChanged(before))} taken out, {words(countChanged(after))} put in
      </p>
      <p className="leading-relaxed text-zinc-800 dark:text-zinc-200">
        {before.map((token, index) => (
          <DiffWord key={index} token={token} as="del" className={REMOVED} />
        ))}
      </p>
      <p className="leading-relaxed text-zinc-800 dark:text-zinc-200">
        {after.map((token, index) => (
          <DiffWord key={index} token={token} as="ins" className={ADDED} />
        ))}
      </p>
    </div>
  );
}

interface DiffWordProps {
  token: DiffToken;
  as: "del" | "ins";
  className: string;
}

function DiffWord({ token, as: Mark, className }: DiffWordProps) {
  return token.changed ? <Mark className={className}>{token.text}</Mark> : token.text;
}
