import calibration from "../../public/models/sentiment/calibration.json";

type Band = (typeof calibration.bands_after)[number];

function percent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

function points(fraction: number): string {
  return (fraction * 100).toFixed(1);
}

function bandName({ from, to }: Band): string {
  if (from === 0) return `Under ${to * 100}%`;
  if (to === 1) return `${from * 100}% or more`;
  return `${from * 100} to ${to * 100}%`;
}

/** Compares what the model claims with how often it is right, from the file calibrate.py writes. */
export function ConfidenceCheck() {
  const bands = [...calibration.bands_after].reverse();
  const surest = bands[0];

  return (
    <section className="mt-6 grid gap-x-10 gap-y-4 border-t border-line pt-6 lg:grid-cols-2">
      <div>
        <h2 className="text-sm font-medium text-ink">How far to trust a percentage</h2>
        <p className="mt-2 text-sm text-soft">
          When the top score was {surest.from * 100}% or more, that label was right{" "}
          {percent(surest.right)} of the time.
        </p>
        <p className="mt-2 text-xs text-muted">
          Checked on {calibration.examples.toLocaleString("en-GB")} public test tweets the model
          never trained on. The model is too sure of itself on its own, so its scores are calibrated
          with one number fitted on a separate set of tweets. That cut the average gap between
          claimed and right from {points(calibration.gap_before)} points to{" "}
          {points(calibration.gap_after)}. Other kinds of text can differ.
        </p>
      </div>
      <div>
        <ul className="space-y-2">
          {bands.map((band) => (
            <BandRow key={band.from} band={band} />
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">
          Bar: how often the label was right. Line: what the model claimed, on average.
        </p>
      </div>
    </section>
  );
}

function BandRow({ band }: { band: Band }) {
  return (
    <li className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-xs tabular-nums text-muted">
      <span>{bandName(band)}</span>
      <span
        role="img"
        aria-label={`Right ${percent(band.right)} of the time, claimed ${percent(band.claimed)}`}
        className="relative h-2 rounded-full bg-track"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-accent"
          style={{ width: percent(band.right) }}
        />
        <span
          className="absolute -inset-y-1 w-0.5 bg-ink"
          style={{ left: percent(band.claimed) }}
        />
      </span>
      <span className="text-right font-medium text-ink">{percent(band.right)}</span>
    </li>
  );
}
