import { worstGroupLine, type Breakdown } from "@/analysis/breakdown";
import { Card } from "./Card";
import { LabelSplit } from "./LabelSplit";
import { Section } from "./Section";

interface Props {
  breakdown: Breakdown;
  /** Every column the messages can be split by. */
  columns: string[];
  onColumn: (column: string) => void;
}

/** The split of each group in a CSV column, so one product or region can be told from another. */
export function GroupSplit({ breakdown, columns, onColumn }: Props) {
  const { column, groups, blank } = breakdown;
  const worstLine = worstGroupLine(groups);

  const picker = columns.length > 1 && (
    <label className="flex items-center gap-2 text-sm text-soft">
      Split by
      <select
        value={column}
        onChange={(event) => onColumn(event.target.value)}
        className="rounded-lg bg-sunken px-3 py-1.5 text-ink"
      >
        {columns.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </label>
  );
  const info = (
    <>
      Largest negative share first. With only a few messages in a group, one more can move its share
      a lot.
      {blank > 0 &&
        ` ${blank} ${blank === 1 ? "message is" : "messages are"} left out because the ${column} was blank.`}
    </>
  );

  return (
    <Card aria-label="Split by column">
      <Section title={`By ${column}`} info={info} actions={picker}>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
          {groups.map(({ name, summary }) => (
            <li key={name} className="min-w-0">
              <p className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-ink [overflow-wrap:anywhere]">{name}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  {summary.total} {summary.total === 1 ? "message" : "messages"}
                </span>
              </p>
              <LabelSplit shares={summary.shares} />
            </li>
          ))}
        </ul>
        {worstLine && <p className="mt-5 text-sm text-soft">{worstLine}</p>}
      </Section>
    </Card>
  );
}
