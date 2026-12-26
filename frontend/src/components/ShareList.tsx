import { Meter } from "./Meter";

export const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

interface Props {
  name: string;
  /** Each label with its share, from 0 to 1. */
  shares: [string, number][];
  faded?: boolean;
  format?: (share: number) => string;
}

/** One way of doing something, with a bar for each share it was measured on. */
export function ShareList({ name, shares, faded, format = percent }: Props) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-medium text-ink">{name}</h3>
      <dl className="space-y-2">
        {shares.map(([label, share]) => (
          <div
            key={label}
            className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-xs tabular-nums"
          >
            <dt className="text-muted first-letter:uppercase">{label}</dt>
            <dd className="contents">
              <Meter value={share} faded={faded} />
              <span className="text-right font-medium text-ink">{format(share)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
